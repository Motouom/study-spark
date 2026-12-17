import { startWait } from "@/lib/wait-time";
import { supabase } from "./supabase";

export type PaymentReference = { externalId: string } | { transactionId: string };
export function rememberCheckout(user: string, reference: PaymentReference | null) {
  try {
    const key = "studyspark.checkout." + user;
    if (reference) sessionStorage.setItem(key, JSON.stringify(reference));
    else sessionStorage.removeItem(key);
  } catch {
    /* Private browsing may block session storage. The order is also in the return URL. */
  }
}
export function readCheckout(user: string, params: URLSearchParams): PaymentReference | null {
  const order = params.get("order");
  if (params.has("payment_return") && order) return { externalId: order };
  try {
    const saved = JSON.parse(sessionStorage.getItem("studyspark.checkout." + user) ?? "null");
    if (saved?.externalId) return { externalId: saved.externalId };
    if (saved?.transactionId) return { transactionId: saved.transactionId };
  } catch {
    /* Use payment history when storage is unavailable. */
  }
  return null;
}
export async function paymentRequest(
  user: string,
  operation: "verify" | "initiate",
  body: PaymentReference | { interval: string; locale?: string },
  signal?: AbortSignal,
) {
  const session = (await supabase?.auth.getSession())?.data.session;
  if (!session?.access_token || session.user.id !== user)
    throw new Error("Sign in again to check payments.");
  const finish = startWait(operation);
  const response = await fetch("/api/payments/fapshi/" + operation, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + session.access_token,
    },
    body: JSON.stringify(body),
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(18000)])
      : AbortSignal.timeout(18000),
  });
  const payload = await response.json();
  finish();
  return { ok: response.ok, http: response.status, payload };
}
export async function openCheckout(user: string, interval: string, locale = "en") {
  const { ok, payload } = await paymentRequest(user, "initiate", { interval, locale });
  if (!ok || !payload.checkoutUrl || !payload.transactionId) return payload.code ?? "unavailable";
  rememberCheckout(user, { transactionId: payload.transactionId });
  window.location.assign(payload.checkoutUrl);
  return "redirect";
}
export function checkoutNotice(code: string, fr: boolean) {
  switch (code) {
    case "active":
      return fr ? "Premium est déjà actif." : "Premium is already active.";
    case "profile_required":
      return fr ? "Termine ton profil avant de payer." : "Complete your profile before paying.";
    case "busy":
      return fr
        ? "Paiement en préparation. Réessaie dans deux minutes."
        : "Checkout is being prepared. Try again in two minutes.";
    case "in_progress":
      return fr
        ? "Vérifie le paiement en cours dans les paramètres avant de payer."
        : "Check your existing payment in Settings before paying again.";
    default:
      return fr
        ? "Paiement indisponible. Vérifie ton historique avant de réessayer."
        : "Checkout unavailable. Check payment history before retrying.";
  }
}
