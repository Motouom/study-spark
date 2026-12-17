import { FreeTopic } from "./FreeTopic";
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
      <p className="mt-3">
        Check your entry route first. These university pages were checked on 17 December 2026.
        Neither supplies a single grade conversion for every programme.
      </p>
      <ul className="my-4 list-disc space-y-3 pl-5">
        <li>
          <a
            className={link}
            href="https://www.ubuea.cm/index.php/faculties-schools/apply-to-university-of-buea/"
          >
            University of Buea
          </a>{" "}
          · Find the current call for your faculty and check compulsory subjects before adding any
          points.
        </li>
        <li>
          <a className={link} href="https://uniba.cm/admissions">
            University of Bamenda
          </a>{" "}
          · Faculties consider academic qualifications. Professional schools may require a
          competitive entrance exam with its own deadlines.
        </li>
      </ul>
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
function Preview({ paper, fr, index }: { paper: Paper; fr: boolean; index: number }) {
  const [minutes, set] = useState("30");
  const review = Math.ceil(Number(minutes) / 5);
  const read = Math.ceil(Number(minutes) / 10);
  const work = Number(minutes) - review - read;
  const part = paper.title.match(/\bP(?:aper\s*)?([12])\b/i)?.[1];
  const id = "paper-" + paper.id;
  return (
    <article className={card + " scroll-mt-6 target:ring-2 target:ring-primary"} id={id}>
      <h3 className="font-semibold">
        <a className={link} href={"#" + id}>
          {part
            ? (fr ? "Épreuve " : "Paper ") +
              part +
              " · " +
              (fr ? "Entraînement " : "Practice ") +
              index
            : paper.title}
        </a>
      </h3>
      {paper.count > 0 && (
        <>
          {" "}
          <p className="mt-2 text-sm">
            {fr ? "Exercices originaux · Référence " : "Original practice · Reference "}
            {paper.id.slice(0, 8)}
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
                  ? `Lis les consignes pendant ${read} min. Consacre ${work} min à un exercice ou à quelques QCM selon le barème. Garde ${review} min pour corriger une erreur et la refaire sans aide.`
                  : `Read the instructions for ${read} min. Spend ${work} min on one problem or a few MCQs, guided by the marks. Use ${review} min to check your work and retry a mistake without notes.`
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
          {g.exercise && (
            <section className={card}>
              <h2 className="mb-3 font-display text-2xl">
                {fr ? "Vérifie ta méthode" : "Check your method"}
              </h2>
              <p>{g.exercise.question}</p>
              <details className="mt-3">
                <summary className="cursor-pointer font-semibold">
                  {fr ? "Comparer ma réponse" : "Compare my answer"}
                </summary>
                <p className="mt-2">{g.exercise.answer}</p>
              </details>
            </section>
          )}
          {["gce-o-level-mathematics", "bepc-mathematiques"].includes(g.slug) && (
            <MathsPractice fr={fr} />
          )}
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
      {papers.map((p, i) => (
        <Preview
          index={
            1 +
            papers
              .slice(0, i)
              .filter(
                (other) =>
                  other.title.match(/\bP(?:aper\s*)?([12])\b/i)?.[1] ===
                  p.title.match(/\bP(?:aper\s*)?([12])\b/i)?.[1],
              ).length
          }
          key={p.id}
          paper={p}
          fr={fr}
        />
      ))}
    </>
  );
}

function MathsPractice({ fr }: { fr: boolean }) {
  const questions = fr
    ? [
        [
          "Algèbre",
          "Résous 3(2x − 1) = 21. Vérifie la solution.",
          "Divise les deux membres par 3 pour obtenir 2x − 1 = 7. Donc 2x = 8 et x = 4. Vérifie en remplaçant x par 4 dans le premier membre. On trouve 3 × 7 = 21.",
          "Si tu développes, multiplie aussi −1 par 3.",
        ],
        [
          "Géométrie",
          "Un terrain rectangulaire mesure 12 m sur 5 m. Calcule la longueur de la diagonale.",
          "Le triangle formé est rectangle. D’après Pythagore, d² = 12² + 5² = 169 m². La longueur est positive, donc d = 13 m.",
          "169 est le carré de la longueur. Vérifie aussi que la diagonale dépasse le plus grand côté.",
        ],
        [
          "Probabilités",
          "Un sac contient 3 boules rouges et 2 bleues indiscernables au toucher. On en tire deux au hasard sans remise. Quelle est la probabilité de tirer deux rouges ?",
          "Au premier tirage, P(rouge) = 3/5. Après une rouge, il reste 2 rouges sur 4 boules. Multiplie les probabilités pour obtenir 3/5 × 2/4 = 3/10.",
          "Sans remise, le nombre total de boules diminue aussi.",
        ],
        [
          "Échelle",
          "Sur une carte à l’échelle 1/50 000, deux villes sont distantes de 6 cm. Trouve la distance réelle en kilomètres.",
          "6 × 50 000 = 300 000 cm. Comme 1 km = 100 000 cm, on trouve 3 km.",
          "Exprime les deux distances dans la même unité avant de convertir.",
        ],
      ]
    : [
        [
          "Algebra",
          "Solve 3(2x − 1) = 21. Check your solution.",
          "Divide both sides by 3 to get 2x − 1 = 7. Add 1 to get 2x = 8, so x = 4. Substitute 4 into the original expression to check that 3 × 7 = 21.",
          "If you expand first, multiply the −1 by 3 too.",
        ],
        [
          "Geometry",
          "A rectangular field is 12 m long and 5 m wide. Find its diagonal.",
          "The sides meet at a right angle. By Pythagoras, d² = 12² + 5² = 169 m². A length is positive, so d = 13 m.",
          "169 is the square of the length. Check that the diagonal exceeds the longest side.",
        ],
        [
          "Probability",
          "A bag contains 3 red balls and 2 blue balls. Pick two at random without replacement. Find the probability that both are red.",
          "The first ball is red with probability 3/5. After drawing a red ball, 2 of the remaining 4 are red. Multiply along this path to get 3/5 × 2/4 = 3/10.",
          "Without replacement the total also decreases. A second denominator of 5 changes the experiment.",
        ],
        [
          "Scale",
          "On a map with scale 1 to 50,000, two towns are 6 cm apart. Find the real distance in kilometres.",
          "Multiply 6 by 50,000 to get 300,000 cm. A kilometre contains 100,000 cm. Divide to obtain 3 km.",
          "Use the same units on both sides of the scale before converting the answer.",
        ],
      ];
  return (
    <>
      <h2 className={heading}>
        {fr ? "Quatre exercices à faire sur papier" : "Four problems to work through on paper"}
      </h2>
      <p>
        {fr
          ? "Barème d’entraînement par exercice · 1 point pour la méthode, 1 pour le résultat avec l’unité éventuelle. Reprends sans aide les questions où tu as perdu un point."
          : "Give yourself one practice mark for the method and one for the result with units where needed. Retry any problem where you lost a mark without looking at the answer."}
      </p>
      {questions.map(([title, q, a, trap]) => (
        <section key={title} className={card}>
          <h3 className="mb-2 font-semibold">{title}</h3>
          <p>{q}</p>
          <details className="mt-3">
            <summary className="cursor-pointer font-semibold">
              {fr ? "Correction et piège" : "Solution and common mistake"}
            </summary>
            <p className="my-3">{a}</p>
            <p>{trap}</p>
          </details>
        </section>
      ))}
      <FreeTopic fr={fr} />
    </>
  );
}
