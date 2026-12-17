import { useEffect } from "react";
import { Navigate, useHydrated } from "@tanstack/react-router";
import { hasSavedSession, sessionHintScript } from "@/lib/session-hint";
import { useSupabaseUser } from "@/hooks/use-supabase-user";
import { track } from "@/lib/analytics";
import { PublicFooter, PublicHeader, urls } from "./PublicShell";
import { GuideLinks } from "./RevisionGuide";
import { FreeTopic } from "./FreeTopic";
import { educationalAppSchema, frenchEducationalAppSchema, jsonLdScript } from "@/lib/seo";
import counts from "@/lib/catalog-counts.json";
import { contact } from "@/lib/contact";
import { ArrowDown, ArrowUpRight } from "lucide-react";

export function Welcome({ fr }: { fr: boolean }) {
  const { user, loaded } = useSupabaseUser();
  const hydrated = useHydrated();
  useEffect(() => {
    if (loaded && !user) track({ name: "landing_view", props: { locale: fr ? "fr" : "en" } });
  }, [loaded, user, fr]);

  // The protected dashboard handles profile loading and first-time onboarding.
  // Only Supabase can decide to redirect. A saved key merely prevents a flash
  // during server hydration, client navigation or a slow token refresh.
  const opening = Boolean(user) || (!loaded && hydrated && hasSavedSession());
  return (
    <>
      {user && <Navigate to="/dashboard" replace />}
      {!loaded && <script dangerouslySetInnerHTML={{ __html: sessionHintScript }} />}
      {(opening || !loaded) && (
        <div
          role="status"
          className={`min-h-dvh place-content-center text-center text-sm text-muted-foreground ${opening ? "grid" : "hidden [.session-hint_&]:grid"}`}
        >
          {fr ? "Vérification de la session…" : "Checking your session…"}
        </div>
      )}
      {!opening && (
        <div className={loaded ? undefined : "[.session-hint_&]:hidden"}>
          <GuestHome fr={fr} />
        </div>
      )}
    </>
  );
}

function GuestHome({ fr }: { fr: boolean }) {
  const { price, help } = urls(fr);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(fr ? frenchEducationalAppSchema() : educationalAppSchema()),
        }}
      />
      <PublicHeader fr={fr} other={urls(!fr).home} />
      <main>
        <section className="mx-auto grid max-w-6xl gap-8 px-5 py-6 md:grid-cols-2 md:items-center md:gap-14 md:py-20">
          <div>
            <p className="mb-5 text-sm font-semibold tracking-wide text-emerald-800 dark:text-emerald-300">
              {fr
                ? "CAMEROUN   /   BEPC · PROBATOIRE · BAC"
                : "CAMEROON   /   GCE O LEVEL & A LEVEL"}
            </p>
            <h1 className="font-display text-[clamp(2.7rem,5.6vw,5rem)] leading-[1.02] tracking-tight">
              {fr ? "Repère les points perdus. " : "Find the marks you missed. "}
              <em className="text-emerald-800 dark:text-emerald-300">
                {fr ? "Refais le calcul." : "Try again."}
              </em>
            </h1>
            <p className="my-5 max-w-md text-lg leading-relaxed">
              {fr
                ? "Réponds à huit questions, vérifie chaque calcul et reprends uniquement les erreurs. Aucun compte nécessaire."
                : "Try eight questions without signing up. See each calculation, then practise just the ones you missed."}
            </p>
            <p className="text-sm text-muted-foreground">
              {fr
                ? "Exercices originaux de StudySpark, indépendants des épreuves officielles."
                : "Original StudySpark practice. These are not official past papers."}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <a
                className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-5 py-3 font-semibold text-white hover:bg-emerald-900"
                href="#practice"
              >
                {fr ? "Essayer gratuitement" : "Try free practice"}
                <ArrowDown size={16} />
              </a>
              <a href="#subjects" className="underline underline-offset-4">
                {fr ? "Voir les matières" : "Browse subjects"}
              </a>
            </div>
            <a href={urls(!fr).home} className="mt-5 inline-block text-sm font-medium underline">
              {fr ? "English · GCE O Level & A Level" : "Français · BEPC, Probatoire et BAC"}
            </a>
          </div>
          <FreeTopic fr={fr} />
        </section>
        <section className="bg-[#113f38] text-[#fffaf1]">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-3">
            {(fr
              ? [
                  [
                    "Réponds sans aide",
                    "Sur papier, note la formule et remplace les valeurs avant de choisir une réponse.",
                  ],
                  [
                    "Retrouve l’erreur",
                    "Compare ton calcul au corrigé. As-tu choisi la bonne valeur de départ ?",
                  ],
                  [
                    "Vérifie demain",
                    "Refais la question sans regarder. Explique la méthode à quelqu’un.",
                  ],
                ]
              : [
                  [
                    "Start on paper",
                    "Write the rule and substitute the numbers before looking at the options.",
                  ],
                  [
                    "Find the first slip",
                    "Compare your method with the solution. Did you use the right starting value?",
                  ],
                  [
                    "Check tomorrow",
                    "Redo the question without notes. Explain the method to a classmate.",
                  ],
                ]
            ).map(([h, p], i) => (
              <div key={h}>
                <span className="font-mono text-sm text-amber-200">0{i + 1}</span>
                <h2 className="my-2 font-display text-3xl">{h}</h2>
                <p className="leading-7 text-emerald-50">{p}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="mx-auto max-w-5xl px-5 pt-14" id="subjects">
          <h2 className="font-display text-4xl">
            {fr ? "Combien de sujets par matière ?" : "How many papers per subject?"}
          </h2>
          <p className="my-4 text-muted-foreground">
            {fr
              ? "Sujets d’entraînement publiés et approuvés au 17 décembre 2026. La sélection varie selon ta série et ton abonnement."
              : "Published, approved practice papers as of 17 December 2026. Your series and plan determine which you can open."}
          </p>
          {Object.entries(counts)
            .filter(([k]) => fr !== ["ordinary", "advanced"].includes(k))
            .map(([k, group]) => (
              <details key={k} className="border-b py-4">
                <summary className="cursor-pointer font-semibold">
                  {k === "advanced" ? "GCE A Level" : k === "ordinary" ? "GCE O Level" : k} ·{" "}
                  {Object.values(group).reduce((sum, n) => sum + n, 0)} {fr ? "sujets" : "papers"}
                </summary>
                <dl className="mt-4 grid gap-x-8 sm:grid-cols-2">
                  {Object.entries(group).map(([s, n]) => (
                    <div className="flex justify-between gap-4 border-t py-2" key={s}>
                      <dt>{s}</dt>
                      <dd className="tabular-nums">{n}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            ))}
          <a
            href={fr ? "/signin?lang=fr" : "/signin"}
            className="mt-6 inline-flex items-center gap-2 font-semibold underline"
          >
            {fr ? "Créer mon profil pour suivre mes résultats" : "Sign in to save my progress"}
            <ArrowUpRight size={16} />
          </a>
        </section>
        <GuideLinks fr={fr} />
        <section className="mx-auto grid max-w-5xl gap-6 px-5 sm:grid-cols-2">
          <div className="rounded-2xl bg-muted p-6">
            <h2 className="font-display text-3xl">{fr ? "Pour les parents" : "For parents"}</h2>
            <p className="my-4 leading-7">
              {fr
                ? "Commencez par le PDF gratuit. Demandez à votre enfant de vous expliquer une erreur corrigée. Premium ouvre le reste du catalogue de sa filière pour 1 500 FCFA par mois ou 12 000 FCFA par an. Aucun prélèvement automatique."
                : "Start with the free worksheet. Ask your child to explain a correction. Premium opens the rest of their curriculum library for 1,500 FCFA a month or 12,000 FCFA a year. No automatic renewal."}
            </p>
            <a href={price} className="underline">
              {fr ? "Comparer les offres" : "Compare plans"}
            </a>
          </div>
          <div className="rounded-2xl border p-6">
            <h2 className="font-display text-3xl">{fr ? "Réviser ensemble" : "Study together"}</h2>
            <p className="my-4 leading-7">
              {fr
                ? "Propose une séance à tes camarades. Comparez vos méthodes avant de regarder les réponses."
                : "Share the free topic with your class. Compare methods before checking the answers."}
            </p>
            <a
              onClick={() => track({ name: "guide_share", props: { fr } })}
              href={
                "https://wa.me/?text=" +
                encodeURIComponent(
                  (fr
                    ? "Révisons les pourcentages ensemble ! "
                    : "Let's practise percentages together! ") +
                    "https://studysparkedu.com" +
                    urls(fr).home +
                    "#practice",
                )
              }
              className="underline"
            >
              {fr ? "Partager sur WhatsApp" : "Share via WhatsApp"}
            </a>
            <a
              className="mt-3 block underline"
              href={contact(fr ? "Demande pour une école" : "School enquiry")}
            >
              {fr ? "Contacter l’équipe pour une école" : "Ask about school access"}
            </a>
          </div>
        </section>
        <section className="mx-auto max-w-5xl px-5 pt-10">
          <details className="rounded-xl border p-5">
            <summary className="cursor-pointer font-semibold">
              {fr
                ? "Installer StudySpark et réviser hors ligne"
                : "Install StudySpark and study offline"}
            </summary>
            <p className="my-3">
              {fr
                ? "Sur Android, ouvre le menu de Chrome puis choisis Installer ou Ajouter à l’écran d’accueil. Sur iPhone, utilise Partager dans Safari puis Sur l’écran d’accueil. Télécharge le PDF ou enregistre le texte d’un guide pour sept jours. Les sujets privés et la synchronisation nécessitent une connexion."
                : "On Android, open the Chrome menu and choose Install app or Add to Home screen. On iPhone, tap Share in Safari, then Add to Home Screen. Download the worksheet or save guide text for seven days. Private papers and syncing need internet."}
            </p>
            <a className="underline" href={help}>
              {fr ? "Besoin d’aide ?" : "Get help"}
            </a>
          </details>
        </section>
      </main>
      <PublicFooter fr={fr} />
    </>
  );
}
