import { useEffect, useState } from "react";
import { PublicHeader, PublicFooter, urls } from "./PublicShell";
import { useI18n } from "@/lib/i18n";
import { track } from "@/lib/analytics";
import { pricingSchema, jsonLdScript } from "@/lib/seo";
import { isPremiumActive } from "@/lib/premium";
import { useProfileSource } from "@/hooks/use-study-profile";
import { contact } from "@/lib/contact";
import { rememberPricing, finishPricing } from "@/lib/return-to";
import {
  checkoutNotice,
  openCheckout,
  paymentRequest,
  readCheckout,
  rememberCheckout,
} from "@/lib/payment-client";
export function Plans() {
  const { locale, t, setLocale } = useI18n();
  const [yearly, setYearly] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);
  const { user, profile } = useProfileSource();
  const userId = user?.id;
  const fr = locale === "fr";
  const { home, help, price } = urls(fr);
  const active = isPremiumActive(profile);
  useEffect(() => {
    if (userId && finishPricing()) setYearly(true);
  }, [userId]);

  // Track pricing page view once on mount
  useEffect(() => {
    track({ name: "premium_view" });
  }, []);

  const [retry, setRetry] = useState(0);
  const [canCheck, setCanCheck] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => {
    if (!userId) return;
    const params = new URLSearchParams(window.location.search);
    const ref = readCheckout(userId, params);
    if (!ref) {
      if (params.has("payment_return")) setPaymentMessage(t("pricing.paymentCheckFailed"));
      return;
    }
    rememberCheckout(userId, ref);
    const controller = new AbortController();
    const signal = controller.signal;
    let timer: number | undefined;
    setCheckingPayment(true);
    setCanCheck(false);
    async function poll(id: string, order: NonNullable<typeof ref>, attempt: number) {
      try {
        const { ok, http, payload } = await paymentRequest(id, "verify", order, signal);
        if (signal.aborted) return;
        if (ok && payload.status === "successful") {
          rememberCheckout(id, null);
          setConfirmed(true);
          track({ name: "payment_success" });
          setPaymentMessage(t("pricing.paymentConfirmed"));
          timer = window.setTimeout(() => window.location.replace("/dashboard"), 1200);
          return;
        }
        if (ok && ["expired", "failed"].includes(payload.status)) {
          track({ name: "payment_failure", props: { reason: payload.status } });
          rememberCheckout(id, null);
          window.history.replaceState(window.history.state, "", window.location.pathname);
          setPaymentMessage(t("pricing.paymentNotConfirmed"));
          setCheckingPayment(false);
          return;
        }
        if (ok && attempt < 5) {
          timer = window.setTimeout(() => void poll(id, order, attempt + 1), 4000);
          return;
        }
        if (ok) track({ name: "payment_pending" });
        if (http === 404) rememberCheckout(id, null);
        setPaymentMessage(t(ok ? "pricing.paymentPending" : "pricing.paymentCheckFailed"));
        setCanCheck(http !== 404);
      } catch {
        if (signal.aborted) return;
        setPaymentMessage(t("pricing.paymentCheckFailed"));
        setCanCheck(true);
      }
      setCheckingPayment(false);
    }
    void poll(userId, ref, 1);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [userId, t, retry]);

  async function startCheckout() {
    if (!user || !profile) {
      rememberPricing(fr ? "/fr/tarifs" : "/pricing", yearly);
      setLocale(locale);
      if (user) {
        window.location.assign("/onboarding");
        return;
      }
      window.location.assign(fr ? "/signin?lang=fr" : "/signin?lang=en");
      return;
    }
    if (checkoutLoading || checkingPayment || confirmed || isPremiumActive(profile)) return;
    setCheckoutLoading(true);
    setPaymentMessage(null);
    const interval = yearly ? "yearly" : "monthly";
    track({ name: "checkout_started", props: { interval } });
    const code = await openCheckout(user.id, interval, locale).catch(() => "unavailable");
    if (code !== "redirect") {
      setPaymentMessage(checkoutNotice(code, locale === "fr"));
      setCheckoutLoading(false);
    }
  }

  const label = yearly
    ? fr
      ? "12 000 FCFA pour un an"
      : "12,000 FCFA for one year"
    : fr
      ? "1 500 FCFA pour un mois"
      : "1,500 FCFA for one month";
  const base = fr ? "/fr" : "";
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(pricingSchema(fr)) }}
      />
      <PublicHeader fr={fr} other={urls(!fr).price} />
      <main className="mx-auto max-w-5xl px-5 py-12">
        <h1 className="text-center font-display text-5xl">
          {fr ? "Choisis ta durée de révision" : "Choose how long to study"}
        </h1>
        <p className="mx-auto my-5 max-w-xl text-center text-lg">
          {fr
            ? "Paiement unique. Pas de renouvellement automatique. Les exercices sont originaux et ne sont pas des épreuves officielles."
            : "Pay once. No automatic renewal. The papers are original practice, independent of official exam boards."}
        </p>
        <section className="my-8 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl border p-7">
            <h2 className="font-display text-3xl">{fr ? "Gratuit" : "Free"} · 0 FCFA</h2>
            <p className="my-5 leading-7">
              {fr
                ? "Sans compte, essaie les 8 exercices sur les pourcentages avec corrigé, télécharge le PDF et consulte les guides."
                : "Without an account, try 8 percentage questions with worked answers, download the PDF and read the guides."}
            </p>
            <p className="mb-6">
              {fr
                ? "Avec un profil, ouvre le premier sujet de chaque type disponible par matière. Le nombre varie selon ta série."
                : "With a profile, open the first paper of each available type per subject. The number varies by series."}
            </p>
            <a
              className="inline-block rounded-full border border-current px-5 py-3 font-semibold"
              href={home + "#practice"}
            >
              {fr ? "Essayer sans compte" : "Practise without signing up"}
            </a>
          </div>
          <div className="rounded-3xl bg-[#113f38] p-7 text-white">
            <h2 className="font-display text-3xl">Premium</h2>
            <p className="my-4">
              {fr
                ? "Ouvre le reste des sujets, cours et fiches de tes matières. Suis tes réponses et utilise le parcours de révision guidé."
                : "Unlock the remaining papers, courses and revision sheets for your subjects. Track answers and use a guided study plan."}
            </p>
            <div className="flex flex-wrap gap-2">
              {[false, true].map((y) => (
                <button
                  key={String(y)}
                  type="button"
                  aria-pressed={yearly === y}
                  onClick={() => setYearly(y)}
                  disabled={checkingPayment || checkoutLoading}
                  className={
                    "rounded-full border px-4 py-2 " +
                    (yearly === y ? "bg-white text-emerald-950" : "")
                  }
                >
                  {t(y ? "pricing.yearly" : "pricing.monthly")}
                </button>
              ))}
            </div>
            <p className="mt-5 text-2xl font-semibold" aria-live="polite">
              {label}
            </p>
            <p className="mt-1 text-sm">
              {fr
                ? "12 mois séparés coûtent 18 000 FCFA. L’année à 12 000 FCFA économise 6 000 FCFA."
                : "12 separate months cost 18,000 FCFA. The 12,000 FCFA annual plan saves 6,000 FCFA."}
            </p>
            <button
              className="my-5 w-full rounded-xl bg-amber-200 px-4 py-3 font-semibold text-emerald-950 disabled:opacity-70"
              onClick={startCheckout}
              disabled={checkoutLoading || checkingPayment || confirmed || active || canCheck}
            >
              {confirmed || active
                ? fr
                  ? "Premium actif"
                  : "Premium active"
                : checkingPayment || checkoutLoading
                  ? "…"
                  : !user
                    ? fr
                      ? "Se connecter pour payer"
                      : "Sign in to pay"
                    : !profile
                      ? fr
                        ? "Compléter le profil"
                        : "Complete profile"
                      : t("pricing.payWithFapshi")}
            </button>
            {paymentMessage && <p role="status">{paymentMessage}</p>}
            {canCheck && (
              <button className="my-3 underline" onClick={() => setRetry((x) => x + 1)}>
                {fr ? "Vérifier le paiement" : "Check payment"}
              </button>
            )}
            <p className="text-sm">
              {fr
                ? "Fapshi propose les moyens disponibles, dont MTN Mobile Money ou Orange Money. Le paiement vaut acceptation des "
                : "Fapshi shows available options such as MTN Mobile Money or Orange Money. By paying you accept the "}
              <a className="underline" href={base + "/terms"}>
                {fr ? "conditions" : "terms"}
              </a>{" "}
              ·{" "}
              <a className="underline" href={base + "/privacy"}>
                {fr ? "confidentialité" : "privacy"}
              </a>{" "}
              ·{" "}
              <a className="underline" href={base + "/refund"}>
                {fr ? "remboursement" : "refunds"}
              </a>
            </p>
          </div>
        </section>
        <section className="mx-auto max-w-3xl space-y-4 leading-7">
          <h2 className="font-display text-3xl">
            {fr ? "Tu paies pour un élève ?" : "Paying for a learner?"}
          </h2>
          <p>
            {fr
              ? "Vérifiez ensemble la classe et les matières sur le compte de l’élève. Un adulte doit approuver le paiement. Saisissez vous-même votre code sur votre téléphone. L’accès reste lié à ce compte."
              : "Check the learner’s class and subjects together on their account. An adult should approve payment and enter their PIN privately on their phone. Access stays with the signed-in learner."}
          </p>
          <p>
            {fr
              ? "L’accès redevient gratuit à l’expiration. Pour continuer, effectue un nouveau paiement. En cas de débit, vérifie l’historique avant de réessayer."
              : "Access returns to Free at expiry. Pay again only if you want more time. If charged, check your payment history before retrying."}
          </p>
          <p>
            {fr
              ? "Demande de remboursement sous 7 jours. Si les contenus ont été consultés et fournis comme prévu, la période ne donne généralement pas droit à un remboursement."
              : "Request a refund within 7 days. If you opened paid materials and the service was delivered as described, that period generally does not qualify."}{" "}
            <a className="underline" href={base + "/refund"}>
              {fr ? "Conditions complètes" : "Full policy"}
            </a>
          </p>
          <div className="flex flex-wrap gap-5 underline">
            <a href={help}>{fr ? "Aide sans connexion" : "Get help without signing in"}</a>
            <a href={contact(fr ? "Accès pour une école" : "School access")}>
              {fr ? "Écoles et groupes" : "Schools and groups"}
            </a>
            <a
              href={
                "https://wa.me/?text=" +
                encodeURIComponent("StudySpark · " + label + " https://studysparkedu.com" + price)
              }
            >
              {fr ? "Partager le tarif" : "Share this price"}
            </a>
          </div>
        </section>
      </main>
      <PublicFooter fr={fr} />
    </>
  );
}
