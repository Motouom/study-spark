import { timingSafeEqual } from "node:crypto";
import { getAuthenticatedUser, getServiceSupabase } from "./server-supabase";
import { rateLimit, rateLimitResponse } from "./rate-limit";
import {
  checkoutLink,
  getFapshiWebhookSecret,
  initiateFapshiPayment,
  paymentEnvironment,
  paymentFields,
  PREMIUM_PRICES_XAF,
  reconcilePayment,
  validReference,
  type Transaction,
} from "./fapshi";

const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const bad = () => reply({ error: "Invalid payment request." }, 400);
async function run(operation: () => Promise<Response>) {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof Response) return error;
    console.error(
      "Payment operation could not be confirmed",
      error instanceof Error ? error.name : "unknown",
    );
    return reply(
      { error: "Payment service unavailable. Check payment history before trying again." },
      503,
    );
  }
}
async function customer(request: Request, action: "initiate" | "verify") {
  const user = await getAuthenticatedUser(request);
  const limit = await rateLimit(
    "payments:" + action + ":" + user.id,
    action === "initiate" ? 5 : 30,
    3600000,
  );
  if (!limit.allowed) throw rateLimitResponse(limit.retryAfterSeconds);
  return user;
}
export function initiateCheckout(request: Request) {
  return run(async () => {
    const user = await customer(request, "initiate");
    const body = await request.json().catch(() => null);
    if (body?.interval !== "monthly" && body?.interval !== "yearly") return bad();
    const interval: "monthly" | "yearly" = body.interval;
    const db = getServiceSupabase();
    const mode = paymentEnvironment();
    for (let attempt = 0; attempt < 2; attempt++) {
      const order = "studyspark_" + interval + "_" + crypto.randomUUID().replaceAll("-", "");
      const { data, error } = await db.rpc("reserve_fapshi_checkout", {
        p_user: user.id,
        p_interval: interval,
        p_external: order,
      });
      if (error || !data) throw new Error("Reservation failed");
      if (data.state === "active" || data.state === "busy" || data.state === "profile_required")
        return reply({ code: data.state }, 409);
      const tx: Transaction = data.transaction;
      if (!tx || tx.user_id !== user.id) throw new Error("Invalid reservation");
      if (data.state === "existing") {
        const check = await reconcilePayment(db, tx);
        if (check.status === "successful") return reply({ code: "active" }, 409);
        if (check.status === "expired" || check.status === "failed") continue;
        if (
          check.status === "pending" ||
          tx.billing_interval !== interval ||
          !tx.checkout_url ||
          tx.amount_xaf !== PREMIUM_PRICES_XAF[interval]
        )
          return reply({ code: "in_progress", transactionId: tx.provider_transaction_id }, 409);
        return reply({
          checkoutUrl: checkoutLink(tx.checkout_url),
          transactionId: tx.provider_transaction_id,
          externalId: tx.external_id,
          reused: true,
        });
      }
      if (
        data.state !== "new" ||
        tx.external_id !== order ||
        tx.amount_xaf !== PREMIUM_PRICES_XAF[interval] ||
        tx.billing_interval !== interval
      )
        throw new Error("Invalid reservation");
      const payment = await initiateFapshiPayment(tx, user.email, body.locale === "fr");
      // A webhook can win the race. Never overwrite a settled transaction or expose an untracked checkout.
      const saved = await db
        .from("payment_transactions")
        .update({
          provider_transaction_id: payment.transId,
          checkout_url: payment.link,
          provider_payload: { environment: mode },
        })
        .eq("id", tx.id)
        .eq("user_id", user.id)
        .is("provider_transaction_id", null)
        .eq("status", "created")
        .select("id")
        .single();
      if (saved.error || !saved.data) throw new Error("Checkout not recorded");
      return reply({
        checkoutUrl: payment.link,
        transactionId: payment.transId,
        externalId: order,
      });
    }
    return reply({ code: "busy" }, 409);
  });
}
export function verifyCheckout(request: Request) {
  return run(async () => {
    const user = await customer(request, "verify");
    const body = await request.json().catch(() => null);
    const byOrder = body?.externalId != null;
    if (
      !validReference(byOrder ? body.externalId : body?.transactionId) ||
      (byOrder && body.transactionId != null)
    )
      return bad();
    const db = getServiceSupabase();
    const { data, error } = await db
      .from("payment_transactions")
      .select(paymentFields)
      .eq("user_id", user.id)
      .eq(
        byOrder ? "external_id" : "provider_transaction_id",
        byOrder ? body.externalId : body.transactionId,
      )
      .maybeSingle();
    if (error) throw error;
    if (!data || data.user_id !== user.id) return reply({ status: "not_found" }, 404);
    if (!data.provider_transaction_id) return reply({ status: "pending" }, 202);
    return reply(await reconcilePayment(db, data as Transaction));
  });
}
export function receiveWebhook(request: Request) {
  return run(async () => {
    const expected = Buffer.from(getFapshiWebhookSecret());
    const actual = Buffer.from(request.headers.get("x-wh-secret") ?? "");
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual))
      return reply({ error: "Unauthorized" }, 401);
    const body = await request.json().catch(() => null);
    if (
      !body ||
      (!validReference(body.transId) && !validReference(body.externalId)) ||
      (body.transId != null && !validReference(body.transId)) ||
      (body.externalId != null && !validReference(body.externalId))
    )
      return bad();
    const db = getServiceSupabase();
    async function lookup(key: string, value: string) {
      const { data, error } = await db
        .from("payment_transactions")
        .select(paymentFields)
        .eq(key, value)
        .maybeSingle();
      if (error) throw error;
      return data as Transaction | null;
    }
    let tx = body.transId ? await lookup("provider_transaction_id", body.transId) : null;
    if (!tx && body.externalId) tx = await lookup("external_id", body.externalId);
    if (!tx) return reply({ received: true, matched: false });
    if (body.externalId && body.externalId !== tx.external_id) return bad();
    const result = await reconcilePayment(db, tx, body.transId ?? tx.provider_transaction_id);
    return reply({ received: true, matched: true, status: result.status });
  });
}
