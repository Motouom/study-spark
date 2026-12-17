import { Logo } from "./Logo";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { email, whatsapp, phone, contact } from "@/lib/contact";
export const urls = (fr: boolean) => ({
  gce: fr ? "/fr/gce" : "/gce",
  home: fr ? "/fr" : "/",
  price: fr ? "/fr/tarifs" : "/pricing",
  help: fr ? "/fr/aide" : "/help",
  about: fr ? "/fr/a-propos" : "/about",
});
export function PublicHeader({ fr, other }: { fr: boolean; other: string }) {
  const { home, price, help, about } = urls(fr);
  const { setLocale } = useI18n();
  const [suggest, set] = useState(false);
  useEffect(() => {
    try {
      const lang = localStorage.getItem("studyspark.locale") || navigator.language;
      set(lang.startsWith("fr") !== fr);
    } catch {
      /* optional */
    }
  }, [fr]);
  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm">
        <Logo to={home} />
        <nav className="order-last flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-3 md:order-none md:w-auto md:gap-6">
          <a href={home + "#practice"}>{fr ? "Exercices" : "Practice"}</a>
          <a href={price}>{fr ? "Tarifs" : "Pricing"}</a>
          <a href={about}>{fr ? "À propos" : "About"}</a>
          <a href={help}>{fr ? "Aide" : "Help"}</a>
          <a
            className="font-bold text-emerald-800 underline decoration-2 underline-offset-4 dark:text-emerald-300"
            href={urls(fr).gce}
          >
            GCE
          </a>
        </nav>
        <div className="flex items-center gap-3">
          <a
            lang={fr ? "en" : "fr"}
            className={
              "underline underline-offset-4 " +
              (suggest ? "font-bold decoration-amber-500 decoration-2" : "")
            }
            href={other}
            onClick={() => setLocale(fr ? "en" : "fr")}
          >
            {fr ? "English" : "Français"}
          </a>
          <a
            className="rounded-full bg-primary px-3 py-2 text-primary-foreground"
            onClick={() => setLocale(fr ? "fr" : "en")}
            href={fr ? "/signin?lang=fr" : "/signin"}
          >
            {fr ? "Connexion" : "Sign in"}
          </a>
        </div>
      </div>
    </header>
  );
}
export function Contacts({ fr }: { fr: boolean }) {
  return (
    <div className="my-4 flex flex-wrap gap-x-5 gap-y-3 text-sm font-medium underline underline-offset-4">
      <a href={"mailto:" + email}>{email}</a>
      <a href={whatsapp}>WhatsApp · {phone}</a>
      <a href={"tel:" + phone.replaceAll(" ", "")}>{fr ? "Appeler" : "Call"}</a>
    </div>
  );
}
export function PublicFooter({ fr }: { fr: boolean }) {
  const { home, price, help, about } = urls(fr);
  return (
    <footer className="mt-12 border-t">
      <div className="mx-auto max-w-6xl px-5 py-10">
        <Logo to={home} />
        <Contacts fr={fr} />
        <nav className="flex flex-wrap gap-5 text-sm">
          {[
            [urls(fr).gce, fr ? "Exercices du GCE" : "Free GCE practice"],
            [
              fr ? "/signin?lang=fr" : "/signin",
              fr ? "Connexion à StudySpark" : "StudySpark login",
            ],
            [about, fr ? "À propos" : "About"],
            [help, fr ? "Aide" : "Help"],
            [price, fr ? "Tarifs" : "Pricing"],
            ...[
              ["terms", fr ? "Conditions" : "Terms"],
              ["privacy", fr ? "Confidentialité" : "Privacy"],
              ["refund", fr ? "Remboursement" : "Refunds"],
            ].map(([path, title]) => [(fr ? "/fr/" : "/") + path, title]),
          ].map(([url, title]) => (
            <a key={url} href={url}>
              {title}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
export function Help({ fr, about = false }: { fr: boolean; about?: boolean }) {
  const other = urls(!fr),
    own = urls(fr);
  return (
    <>
      <PublicHeader fr={fr} other={about ? other.about : other.help} />
      <main className="mx-auto max-w-3xl px-5 py-12 leading-7">
        <h1 className="mb-6 font-display text-4xl md:text-6xl">
          {about
            ? fr
              ? "À propos de StudySpark"
              : "About StudySpark"
            : fr
              ? "Aide sans connexion"
              : "Get help without signing in"}
        </h1>
        {about ? (
          <>
            <p>
              {fr
                ? "StudySpark est un outil de révision indépendant conçu pour les élèves du Cameroun. Nous proposons des exercices originaux pour le GCE, le BEPC, le Probatoire et le Baccalauréat. Nous ne représentons aucun jury d’examen."
                : "StudySpark is an independent revision tool for students in Cameroon preparing for the GCE, BEPC, Probatoire and Baccalauréat. We write practice material and have no affiliation with the exam boards."}
            </p>
            <h2 className="mb-3 mt-8 font-display text-3xl">
              {fr ? "Comment vérifier une réponse" : "How to check an answer"}
            </h2>
            <p>
              {fr
                ? "Essaie d’abord l’exercice sur papier. Compare chaque étape avec le corrigé. L’IA peut aider à mettre en forme les sujets et à expliquer un calcul. Elle peut se tromper. Une publication ne vaut pas validation par un enseignant."
                : "Try the problem on paper first. Compare each step with the working. AI can assist with formatting papers and explaining steps, and it can make mistakes. Publication alone does not mean a teacher has verified an answer."}
            </p>
            <p className="my-4">
              {fr
                ? "Signale une erreur en précisant le titre, le numéro et ton raisonnement. Les enseignants peuvent aussi proposer une correction."
                : "Send us the title, question number and your reasoning if you spot an error. Teachers can also offer corrections."}
            </p>
            <a className="underline" href={own.home + "#practice"}>
              {fr ? "Tester le cours gratuit" : "Try the free topic"}
            </a>
          </>
        ) : (
          <>
            <p>
              {fr
                ? "Compte bloqué, paiement en attente ou erreur dans un exercice ? Contacte-nous ici. Ne communique jamais ton code secret, ton mot de passe ou un code reçu par SMS."
                : "Locked out, waiting for a payment or found an error? Contact us here. Never send a PIN, password or one-time code."}
            </p>
            <Contacts fr={fr} />
            <div className="my-6 grid gap-3 sm:grid-cols-2">
              {(fr
                ? [
                    "Connexion",
                    "Paiement ou remboursement",
                    "Signaler une erreur",
                    "École ou groupe d’étude",
                  ]
                : [
                    "Sign-in help",
                    "Payment or refund",
                    "Report an answer error",
                    "School or study group",
                  ]
              ).map((reason) => (
                <a key={reason} href={contact(reason)} className="rounded-xl border p-4 underline">
                  {reason}
                </a>
              ))}
            </div>
            <p>
              {fr
                ? "Après un débit, vérifie l’historique des paiements avant de réessayer. Transmets la référence, la date et le montant par e-mail. Pour une école, indique le nombre d’élèves et les examens visés."
                : "If charged, check payment history before paying again. Email the reference, date and amount. For a school enquiry, include the number of learners and exams."}
            </p>
            <a className="mt-5 block underline" href={(fr ? "/fr" : "") + "/refund"}>
              {fr ? "Conditions de remboursement" : "Refund eligibility"}
            </a>
          </>
        )}
      </main>
      <PublicFooter fr={fr} />
    </>
  );
}
