import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { initiateCheckout, verifyCheckout, receiveWebhook } from "./payment-handlers";
import { checkoutLink, paymentEnvironment } from "./fapshi";
const mock = vi.hoisted(() => ({ user: vi.fn(), db: vi.fn(), limit: vi.fn() }));
vi.mock("./server-supabase", () => ({
  getAuthenticatedUser: mock.user,
  getServiceSupabase: mock.db,
}));
vi.mock("./rate-limit", () => ({
  rateLimit: mock.limit,
  rateLimitResponse: () => new Response(null, { status: 429 }),
}));
const req = (body: unknown, secret = "fixture") =>
  new Request("https://app.invalid/", {
    method: "POST",
    headers: { "x-wh-secret": secret },
    body: JSON.stringify(body),
  });
const tx = {
  id: "tx",
  user_id: "student",
  external_id: "order",
  provider_transaction_id: "ref",
  billing_interval: "monthly",
  amount_xaf: 1500,
  status: "created",
  checkout_url: "https://checkout.fapshi.com/test",
};
const receipt = {
  transId: "ref",
  externalId: "order",
  userId: "student",
  amount: 1500,
  status: "SUCCESSFUL",
  currency: "XAF",
  transType: "Collection",
};
const http = vi.fn(),
  rpc = vi.fn(),
  lookup = vi.fn(),
  save = vi.fn(),
  eq = vi.fn();
const verify = () => verifyCheckout(req({ transactionId: "ref" }));
beforeEach(() => {
  vi.stubEnv("FAPSHI_ENVIRONMENT", "sandbox");
  vi.stubEnv("VERCEL_ENV", "test");
  vi.stubEnv("FAPSHI_WEBHOOK_SECRET", "fixture");
  vi.stubEnv("FAPSHI_API_USER", "fixture");
  vi.stubEnv("FAPSHI_API_KEY", "fixture");
  vi.stubEnv("APP_PUBLIC_URL", "https://app.invalid");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", http);
  mock.user.mockResolvedValue({ id: "student" });
  mock.limit.mockResolvedValue({ allowed: true });
  const chain = {
    select: vi.fn().mockReturnThis(),
    eq,
    is: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    maybeSingle: lookup,
    single: save,
  };
  eq.mockReturnValue(chain);
  mock.db.mockReturnValue({ from: () => chain, rpc });
  lookup.mockResolvedValue({ data: tx });
  save.mockResolvedValue({ data: { id: "tx" } });
  rpc.mockImplementation(async (name, args) =>
    name === "reserve_fapshi_checkout"
      ? {
          data: {
            state: "new",
            transaction: {
              ...tx,
              external_id: args.p_external,
              billing_interval: args.p_interval,
              amount_xaf: args.p_interval === "monthly" ? 1500 : 12000,
            },
          },
        }
      : { data: { status: args.p_receipt.status } },
  );
  http.mockImplementation(async () => Response.json(receipt));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it.each([
  ["yearly", 12000, "fr", "/fr/tarifs"],
  ["monthly", 1500, "fr", "/fr/tarifs"],
  ["yearly", 12000, "en", "/pricing"],
  ["monthly", 1500, "en", "/pricing"],
  ["monthly", 1500, "https://example.invalid", "/pricing"],
] as const)("prices %s on the server", async (interval, amount, locale, path) => {
  http.mockResolvedValue(Response.json({ transId: "ref", link: tx.checkout_url }));
  const res = await initiateCheckout(req({ interval, amount: 1, locale }));
  expect(res.status).toBe(200);
  expect((await res.json()).transactionId).toBe("ref");
  expect(http.mock.calls[0][0]).toBe("https://sandbox.fapshi.com/initiate-pay");
  const sent = JSON.parse(http.mock.calls[0][1].body);
  expect(sent.amount).toBe(amount);
  expect(new URL(sent.redirectUrl).pathname).toBe(path);
  expect(new URL(sent.redirectUrl).origin).toBe("https://app.invalid");
  expect(new URL(sent.redirectUrl).searchParams.get("order")).toBe(sent.externalId);
  expect(save).toHaveBeenCalledOnce();
});
it.each(["MTN Mobile Money", "Orange Money"])("settles a verified %s callback", async (medium) => {
  http.mockResolvedValue(
    Response.json({ ...receipt, medium, amount: "1500", payerName: "discard" }),
  );
  const res = await receiveWebhook(req({ transId: "ref", status: "FAILED" }));
  expect((await res.json()).status).toBe("successful");
  expect(rpc.mock.calls[0][1].p_receipt).not.toHaveProperty("payerName");
  expect(rpc.mock.calls[0][1].p_receipt.medium).toBe(medium);
});
it.each(["CREATED", "PENDING", "FAILED", "EXPIRED"])(
  "ignores webhook success when provider says %s",
  async (status) => {
    http.mockResolvedValue(Response.json({ ...receipt, status }));
    expect((await (await receiveWebhook(req(receipt))).json()).status).toBe(status.toLowerCase());
  },
);
it.each([
  { amount: 1 },
  { amount: null },
  { amount: "1.5e3" },
  { currency: "USD" },
  { externalId: "other" },
  { transId: "other" },
  { userId: "other" },
  { status: "UNKNOWN" },
  { transType: "Payout" },
])("rejects invalid receipt %j", async (patch) => {
  http.mockResolvedValue(Response.json({ ...receipt, ...patch }));
  expect((await verify()).status).toBe(503);
  expect(rpc).not.toHaveBeenCalled();
});
it("won't expose a link if saving fails", async () => {
  http.mockResolvedValue(Response.json({ transId: "ref", link: tx.checkout_url }));
  save.mockResolvedValue({ error: { message: "lost" } });
  const res = await initiateCheckout(req({ interval: "monthly" }));
  expect(res.status).toBe(503);
  expect(await res.json()).not.toHaveProperty("checkoutUrl");
});
it("reports a settlement failure and permits retry", async () => {
  rpc.mockResolvedValueOnce({ error: { message: "fail" } });
  expect((await verify()).status).toBe(503);
  expect((await (await verify()).json()).status).toBe("successful");
});
it("checks ownership and never selects an unrelated latest transaction", async () => {
  expect((await verifyCheckout(req({}))).status).toBe(400);
  lookup.mockResolvedValue({ data: null });
  expect((await verify()).status).toBe(404);
  expect(eq).toHaveBeenCalledWith("user_id", "student");
  expect(http).not.toHaveBeenCalled();
});
it("uses the order id on cross-tab returns", async () => {
  expect((await verifyCheckout(req({ externalId: "order" }))).status).toBe(200);
  expect(eq).toHaveBeenCalledWith("external_id", "order");
});
it("recovers when a verified webhook arrives before the checkout id is saved", async () => {
  lookup
    .mockResolvedValueOnce({ data: null })
    .mockResolvedValueOnce({ data: { ...tx, provider_transaction_id: null } });
  expect((await receiveWebhook(req(receipt))).status).toBe(200);
  expect(rpc).toHaveBeenCalledOnce();
});
it("rejects invalid webhook secrets and malformed payloads", async () => {
  expect((await receiveWebhook(req(receipt, "invalid"))).status).toBe(401);
  expect((await receiveWebhook(req({}))).status).toBe(400);
  expect(http).not.toHaveBeenCalled();
});
it("blocks malformed, unauthenticated and throttled checkout", async () => {
  expect((await initiateCheckout(req({ interval: "weekly" }))).status).toBe(400);
  mock.user.mockRejectedValueOnce(new Response(null, { status: 401 }));
  expect((await verify()).status).toBe(401);
  mock.limit.mockResolvedValue({ allowed: false });
  expect((await verify()).status).toBe(429);
  expect(http).not.toHaveBeenCalled();
});
it.each(["busy", "active", "profile_required"])(
  "avoids extra provider calls when %s",
  async (state) => {
    rpc.mockResolvedValue({ data: { state } });
    expect((await initiateCheckout(req({ interval: "monthly" }))).status).toBe(409);
    expect(http).not.toHaveBeenCalled();
  },
);
it.each(["PENDING", "CREATED", "SUCCESSFUL"])(
  "rechecks existing %s orders without creating another payment",
  async (status) => {
    rpc.mockResolvedValueOnce({ data: { state: "existing", transaction: tx } });
    http.mockResolvedValue(Response.json({ ...receipt, status }));
    const res = await initiateCheckout(req({ interval: "monthly" }));
    expect(res.status).toBe(status === "CREATED" ? 200 : 409);
    expect(http).toHaveBeenCalledOnce();
    expect(http.mock.calls[0][1].method).toBe("GET");
  },
);
it("fails closed on timeout, malformed JSON and upstream errors", async () => {
  http
    .mockRejectedValueOnce(new Error("timeout"))
    .mockResolvedValueOnce(new Response("invalid"))
    .mockResolvedValueOnce(Response.json(receipt, { status: 500 }));
  for (let i = 0; i < 3; i++) expect((await verify()).status).toBe(503);
  expect(rpc).not.toHaveBeenCalled();
});
it("rejects unexpected checkout destinations", () => {
  for (const link of [
    "http://checkout.fapshi.com",
    "https://fapshi.com.example.org",
    "https://user@checkout.fapshi.com",
    "javascript:1",
  ])
    expect(() => checkoutLink(link)).toThrow();
});
it("does not silently switch live and sandbox environments", () => {
  vi.stubEnv("VERCEL_ENV", "production");
  expect(() => paymentEnvironment()).toThrow();
  vi.stubEnv("FAPSHI_ENVIRONMENT", "live");
  vi.stubEnv("VERCEL_ENV", "preview");
  expect(() => paymentEnvironment()).toThrow();
  vi.stubEnv("FAPSHI_ENVIRONMENT", "");
  expect(() => paymentEnvironment()).toThrow();
});
