import { useState } from "react";
import { guidePath, topics } from "@/lib/guides";
import { bySlug, childrenOf } from "@/lib/revision-directory";
import type { resourceFor } from "@/lib/revision-resources";

type Resource = ReturnType<typeof resourceFor>;
import type { Paper } from "@/lib/revision-resources";
const heading = "font-display text-3xl mt-9 mb-4";
const link = "underline underline-offset-4";
const card = "rounded-xl border bg-surface p-5 my-5";
export function ResourceLinks({ parent, fr }: { parent: string; fr: boolean }) {
  const items = childrenOf(parent);
  return (
    <>
      {["subject", "strategy", "practice"].map((kind, i) => {
        const group = items.filter((x) => x.kind === kind);
        if (!group.length) return null;
        return (
          <section key={kind}>
            <h2 className={heading}>
              {
                (fr
                  ? [
                      "Réviser par matière",
                      "Méthodes et conseils",
                      "Exercice corrigé et aperçu du sujet",
                    ]
                  : [
                      "Revise by subject",
                      "Study plans and advice",
                      "Worked exercise and paper preview",
                    ])[i]
              }
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {group.map((x) => (
                <li key={x.slug}>
                  <a className="block rounded-lg border p-4 hover:underline" href={guidePath(x)}>
                    {x.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
function Points() {
  const [values, set] = useState(["", "", "", "", ""]);
  const valid = values.every((v) => v === "" || (Number.isFinite(+v) && +v >= 0 && +v <= 10000));
  return (
    <section className={card}>
      <h2 className="font-display text-2xl">A Level points calculator</h2>
      <p className="my-3">
        Enter only the points your programme assigns to each eligible subject. Leave unused subjects
        blank.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {values.map((v, i) => (
          <label key={i}>
            Subject {i + 1}
            <input
              className="w-full rounded border bg-background p-2"
              type="number"
              min="0"
              step="any"
              max="10000"
              value={v}
              onChange={(e) => set(values.map((old, j) => (j === i ? e.target.value : old)))}
            />
          </label>
        ))}
      </div>
      <output className="my-4 block font-semibold">
        {valid
          ? "Total points · " + Number(values.reduce((n, v) => n + Number(v), 0).toFixed(4))
          : "Enter values from 0 to 10,000."}
      </output>
      <button type="button" className={link} onClick={() => set(values.map(() => ""))}>
        Clear values
      </button>
    </section>
  );
}
function Preview({ paper, fr }: { paper: Paper; fr: boolean }) {
  const [minutes, set] = useState("30");
  const review = Math.ceil(Number(minutes) / 5);
  const seconds = Math.floor(((Number(minutes) - review) * 60) / Math.max(1, paper.count));
  const id = "paper-" + paper.id;
  return (
    <article className={card + " scroll-mt-6 target:ring-2 target:ring-primary"} id={id}>
      <h3 className="font-semibold">
        <a className={link} href={"#" + id}>
          {paper.title}
        </a>
      </h3>
      {paper.count > 0 && (
        <>
          {" "}
          <p className="mt-2 text-sm">
            {paper.count} {fr ? "blocs de questions" : "question blocks"}
          </p>
          <details className="my-4">
            <summary className="cursor-pointer font-semibold">
              {fr ? "Planifier ma séance" : "Plan my practice session"}
            </summary>
            <label className="my-3 block">
              {fr ? "Durée choisie (min)" : "Available minutes"}{" "}
              <input
                className="w-24 rounded border bg-background p-2"
                type="number"
                min="5"
                max="180"
                value={minutes}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <output>
              {+minutes >= 5 && +minutes <= 180 && Number.isInteger(+minutes)
                ? fr
                  ? `Prévois environ ${seconds} s par bloc et garde ${review} min pour la relecture. Adapte ce rythme au barème.`
                  : `Allow about ${seconds} seconds per block and save ${review} minutes for review. Adjust for the marks available.`
                : fr
                  ? "Entre un nombre entier de 5 à 180."
                  : "Enter a whole number from 5 to 180."}
            </output>
          </details>
        </>
      )}
      <a
        className="inline-block rounded-lg bg-primary px-4 py-2 text-primary-foreground"
        href={"/course/" + paper.id}
      >
        {fr ? "Ouvrir le sujet dans StudySpark" : "Open paper in StudySpark"}
      </a>
    </article>
  );
}
export function RevisionResource({ g }: { g: Resource }) {
  const { fr } = g;
  if (g.resource === "strategy")
    return (
      <>
        <p className="mt-6 text-lg">{g.intro}</p>
        {g.sections.map(([h, p]) => (
          <section key={h}>
            <h2 className={heading}>{h}</h2>
            <p>{p}</p>
          </section>
        ))}
        {g.slug === "cameroon-gce-a-level-points" && <Points />}
        {["cameroon-gce-grading-results", "cameroon-gce-a-level-points"].includes(g.slug) && (
          <p className="mt-6">
            Cameroon GCE Board examination information ·{" "}
            <a className={link} href="https://camgceb.org/examinations/gce-ordinary-level/">
              Ordinary Level
            </a>{" "}
            ·{" "}
            <a className={link} href="https://camgceb.org/examinations/gce-advanced-level/">
              Advanced Level
            </a>
          </p>
        )}
        <h2 className={heading}>{fr ? "Pour continuer" : "Keep practising"}</h2>
        <ul className="space-y-3">
          {g.related.map((s) => {
            const r = bySlug(s) ?? topics.find((t) => t.slug === s);
            return (
              r && (
                <li key={s}>
                  <a className={link} href={guidePath(r)}>
                    {r.title}
                  </a>
                </li>
              )
            );
          })}
        </ul>
      </>
    );
  const subject = g.resource === "subject";
  const papers = g.papers;
  return (
    <>
      {subject ? (
        <>
          {papers.length > 0 && (
            <a className={"mt-5 inline-block " + link} href="#papers">
              {fr ? "Voir les sujets" : "Browse practice papers"} ({papers.length})
            </a>
          )}
          <h2 className={heading}>{g.unit}</h2>
          <p>{g.method}</p>
          <section className={card}>
            <h2 className="mb-3 font-display text-2xl">
              {fr ? "Exemple expliqué" : "Worked example"}
            </h2>
            <p>{g.example}</p>
          </section>
          <h2 className={heading}>{fr ? "Erreur à éviter" : "Common mistake"}</h2>
          <p>{g.trap}</p>
          <ResourceLinks parent={g.slug} fr={fr} />
        </>
      ) : (
        <>
          <h2 className={heading}>
            {fr ? "Exercice original de StudySpark" : "Original StudySpark warm-up"}
          </h2>
          <p>{g.question}</p>
          <details className={card}>
            <summary className="cursor-pointer font-semibold">
              {fr ? "Voir la correction" : "Show worked solution"}
            </summary>
            <p className="mt-4">{g.answer}</p>
          </details>
        </>
      )}
      <h2 className={heading} id="papers">
        {fr ? "Sujets d’entraînement" : "Practice papers"}
      </h2>
      {papers.length === 0 ? (
        <p>
          {g.unavailable
            ? fr
              ? "Les aperçus sont temporairement indisponibles."
              : "Paper previews are temporarily unavailable."
            : fr
              ? "Aucun sujet disponible pour le moment."
              : "No papers are currently available."}
        </p>
      ) : (
        <p>
          {fr
            ? "Les exemples gratuits sont indépendants des sujets. La consultation intégrale nécessite une connexion et peut dépendre de ta classe et de ton abonnement."
            : "The free examples are separate from the papers. Sign in for full access, which depends on your class and plan."}
        </p>
      )}
      {papers.map((p) => (
        <Preview key={p.id} paper={p} fr={fr} />
      ))}
    </>
  );
}
