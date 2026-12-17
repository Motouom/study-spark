import type { SupabaseClient } from "@supabase/supabase-js";

export type BillingInterval = "monthly" | "yearly";
export const PREMIUM_PRICES_XAF = { monthly: 1500, yearly: 12000 } as const;
const statuses = ["created", "pending", "successful", "failed", "expired"] as const;
export type PaymentStatus = (typeof statuses)[number];
export type Transaction = {
  id: string;
  user_id: string;
  billing_interval: BillingInterval;
  amount_xaf: number;
  external_id: string;
  provider_transaction_id: string | null;
  checkout_url: string | null;
  status: PaymentStatus;
};
export const paymentFields =
  "id,user_id,billing_interval,amount_xaf,external_id,provider_transaction_id,checkout_url,status";

function env(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error("Payment service is not configured");
  return value;
}
export function getFapshiWebhookSecret() {
  return env("FAPSHI_WEBHOOK_SECRET");
}
export function paymentEnvironment() {
  const mode = env("FAPSHI_ENVIRONMENT");
  if (mode !== "live" && mode !== "sandbox") throw new Error("Invalid payment environment");
  if (
    (process.env.VERCEL_ENV === "production" && mode !== "live") ||
    (process.env.VERCEL_ENV === "preview" && mode === "live")
  )
    throw new Error("Mismatched deployment");
  return mode;
}
export function validReference(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,160}$/.test(value);
}
export function checkoutLink(value: unknown) {
  if (typeof value !== "string") throw new Error("Missing checkout link");
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    !/(^|\.)fapshi\.com$/.test(url.hostname)
  )
    throw new Error("Invalid checkout link");
  return url.href;
}
async function provider(path: string, body?: object) {
  const res = await fetch("https://" + paymentEnvironment() + ".fapshi.com/" + path, {
    method: body ? "POST" : "GET",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
    headers: {
      "Content-Type": "application/json",
      apiuser: env("FAPSHI_API_USER"),
      apikey: env("FAPSHI_API_KEY"),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error("Payment service unavailable");
  const payload = await res.json();
  if (!payload || !validReference(payload.transId)) throw new Error("Missing payment reference");
  return payload;
}
export async function initiateFapshiPayment(tx: Transaction, email?: string, fr = false) {
  const origin =
    paymentEnvironment() === "live"
      ? "https://studysparkedu.com"
      : new URL(process.env.APP_PUBLIC_URL || "http://localhost:8082").origin;
  const payment = await provider("initiate-pay", {
    amount: tx.amount_xaf,
    email,
    externalId: tx.external_id,
    userId: tx.user_id,
    redirectUrl:
      origin +
      (fr ? "/fr/tarifs" : "/pricing") +
      "?payment_return=1&order=" +
      encodeURIComponent(tx.external_id),
    message:
      "StudySpark Premium · " +
      (tx.billing_interval === "monthly" ? (fr ? "1 mois" : "1 month") : fr ? "1 an" : "1 year"),
  });
  return { transId: payment.transId as string, link: checkoutLink(payment.link) };
}
export async function reconcilePayment(
  db: SupabaseClient,
  tx: Transaction,
  reference = tx.provider_transaction_id,
) {
  if (
    !validReference(reference) ||
    (tx.provider_transaction_id && reference !== tx.provider_transaction_id)
  )
    throw new Error("Invalid payment reference");
  const receipt = await provider("payment-status/" + encodeURIComponent(reference));
  const status = String(receipt.status).toLowerCase() as PaymentStatus;
  if (
    receipt.transId !== reference ||
    !statuses.includes(status) ||
    (receipt.transType != null && String(receipt.transType).toLowerCase() !== "collection") ||
    (receipt.currency != null && receipt.currency !== "XAF") ||
    (receipt.externalId != null && receipt.externalId !== tx.external_id) ||
    (!tx.provider_transaction_id && receipt.externalId !== tx.external_id) ||
    (receipt.userId != null && receipt.userId !== tx.user_id) ||
    ((status === "successful" || receipt.amount != null) &&
      receipt.amount !== tx.amount_xaf &&
      receipt.amount !== String(tx.amount_xaf))
  )
    throw new Error("Payment details could not be confirmed");
  // Keep payer contact details out of the local receipt.
  const { data, error } = await db.rpc("settle_fapshi_payment", {
    p_id: tx.id,
    p_receipt: {
      transId: reference,
      status,
      amount: receipt.amount,
      currency: receipt.currency,
      externalId: receipt.externalId,
      userId: receipt.userId,
      financialTransId: receipt.financialTransId,
      medium: receipt.medium,
      serviceName: receipt.serviceName,
      dateConfirmed: receipt.dateConfirmed,
    },
  });
  if (error || !data || !statuses.includes(data.status)) throw new Error("Settlement unavailable");
  return data as { status: PaymentStatus; premiumUntil?: string; alreadyProcessed?: boolean };
}
