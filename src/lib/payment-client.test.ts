import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { paymentRequest, openCheckout, readCheckout, rememberCheckout } from "./payment-client";
const session = vi.hoisted(() => vi.fn());
vi.mock("./supabase", () => ({ supabase: { auth: { getSession: session } } }));
const assign = vi.fn(),
  http = vi.fn();
beforeEach(() => {
  const keys = new Map();
  vi.stubGlobal("sessionStorage", {
    setItem: (k: string, v: string) => keys.set(k, v),
    getItem: (k: string) => keys.get(k),
    removeItem: (k: string) => keys.delete(k),
  });
  vi.stubGlobal("window", { location: { assign } });
  vi.stubGlobal("fetch", http);
  session.mockResolvedValue({
    data: { session: { user: { id: "one" }, access_token: "fixture" } },
  });
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});
it("uses the signed-in token for retries and stores the exact reference before redirect", async () => {
  http.mockResolvedValue(
    Response.json({ transactionId: "x", checkoutUrl: "https://checkout.fapshi.com/x" }),
  );
  await openCheckout("one", "monthly");
  expect(http.mock.calls[0][1].headers.Authorization).toBe("Bearer fixture");
  expect(assign).toHaveBeenCalledWith("https://checkout.fapshi.com/x");
  expect(readCheckout("one", new URLSearchParams())).toEqual({ transactionId: "x" });
  expect(readCheckout("two", new URLSearchParams())).toBeNull();
});
it("does not post with a different account after a tab switch", async () => {
  await expect(paymentRequest("two", "verify", { transactionId: "x" })).rejects.toThrow();
  expect(http).not.toHaveBeenCalled();
});
it("uses the redirected order over an old reference", () => {
  rememberCheckout("one", { transactionId: "old" });
  expect(readCheckout("one", new URLSearchParams("payment_return=1&order=new"))).toEqual({
    externalId: "new",
  });
  rememberCheckout("one", null);
  expect(readCheckout("one", new URLSearchParams())).toBeNull();
});
it("keeps unconfirmed payments out of checkout", async () => {
  http.mockResolvedValue(Response.json({ code: "in_progress" }, { status: 409 }));
  expect(await openCheckout("one", "yearly")).toBe("in_progress");
  expect(assign).not.toHaveBeenCalled();
});
it("supports private browsing with storage disabled", () => {
  vi.stubGlobal("sessionStorage", {
    getItem() {
      throw Error();
    },
    setItem() {
      throw Error();
    },
  });
  rememberCheckout("one", { externalId: "x" });
  expect(readCheckout("one", new URLSearchParams("payment_return=1&order=x"))).toEqual({
    externalId: "x",
  });
});
