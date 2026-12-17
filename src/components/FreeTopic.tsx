import { PdfViewButton } from "./PdfReader";
import { useState } from "react";
import data from "@/lib/free-topic.json";
import { track } from "@/lib/analytics";
import { Check, ArrowRight, Download } from "lucide-react";
export const topic = data as [string, string, string[], number, string, string][];
export function FreeTopic({ fr }: { fr: boolean }) {
  const [answers, setAnswers] = useState<number[]>([]);
  const [order, setOrder] = useState(topic.map((_, i) => i));
  const worksheet = fr ? "/pourcentages.pdf" : "/percentages.pdf";
  const [i, setI] = useState(0);
  const [en, frText, choices, right, why, pourquoi] = topic[order[i]];
  const choice = answers[i],
    answered = choice !== undefined,
    done = answered && i === order.length - 1;
  const missed = order.filter((n, j) => answers[j] !== topic[n][3]);
  function answer(n: number) {
    if (answered) return;
    if (!i) track({ name: "topic_start", props: { fr } });
    if (i === order.length - 1) track({ name: "topic_finish", props: { fr } });
    setAnswers([...answers, n]);
  }
  return (
    <section
      id="practice"
      className="scroll-mt-20 rounded-3xl border border-emerald-800/20 bg-card p-5 shadow-xl shadow-emerald-950/5 sm:p-8"
    >
      <div className="flex items-center justify-between gap-3 text-sm font-semibold">
        <span>{fr ? "Maths · Pourcentages" : "Maths · Percentages"}</span>
        <span>
          {i + 1} / {order.length}
        </span>
      </div>
      <div className="my-4 flex gap-1" aria-hidden>
        {order.map((n, j) => (
          <span
            key={n}
            className={
              "h-1.5 flex-1 rounded-full " +
              (j === i
                ? "bg-amber-500"
                : j > i
                  ? "bg-muted"
                  : answers[j] === topic[n][3]
                    ? "bg-emerald-600"
                    : "bg-rose-500")
            }
          />
        ))}
      </div>
      <h2 aria-live="polite" className="my-5 font-display text-2xl leading-snug">
        {fr ? frText : en}
      </h2>
      <div className="grid grid-cols-2 gap-2">
        {choices.map((v, n) => (
          <button
            key={n}
            disabled={answered}
            onClick={() => answer(n)}
            className={
              "flex items-center gap-2 rounded-xl border p-3 text-left font-medium enabled:hover:border-emerald-600 " +
              (answered && n === right
                ? "bg-emerald-100 text-emerald-950"
                : choice === n
                  ? "bg-rose-100 text-rose-950"
                  : "")
            }
          >
            <span className="text-sm opacity-75">{"ABCD"[n]}</span>
            {v}
            {answered && n === right && <Check size={16} />}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {answered ? (
          <div className="mt-4">
            <strong>
              {choice === right
                ? fr
                  ? "Bonne réponse !"
                  : "Correct!"
                : (fr ? "Réponse attendue · " : "Correct answer · ") + "ABCD"[right]}
            </strong>
            <p className="mt-1 leading-relaxed">{fr ? pourquoi : why}</p>
            {done && (
              <p className="my-3 font-bold">
                {order.length - missed.length} / {order.length} ·{" "}
                {missed.length
                  ? fr
                    ? "Reprends tes erreurs."
                    : "Try your missed questions again."
                  : fr
                    ? "Série réussie !"
                    : "All correct!"}
              </p>
            )}
            <button
              className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 font-semibold text-white"
              onClick={() => {
                if (!done) {
                  setI(i + 1);
                  return;
                }
                setOrder(missed.length ? missed : topic.map((_, n) => n));
                setAnswers([]);
                setI(0);
              }}
            >
              {done
                ? missed.length
                  ? fr
                    ? "Corriger mes erreurs"
                    : "Retry missed questions"
                  : fr
                    ? "Recommencer"
                    : "Start again"
                : fr
                  ? "Question suivante"
                  : "Next question"}{" "}
              <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            {fr
              ? "Choisis une réponse pour voir le calcul."
              : "Choose an answer to see the working."}
          </p>
        )}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <PdfViewButton
          fr={fr}
          title={fr ? "Pourcentages" : "Percentages"}
          url={worksheet}
          filename={worksheet.slice(1)}
          className="min-h-11 rounded-xl border px-4 text-sm font-semibold hover:bg-muted"
        >
          {fr ? "Lire la fiche PDF" : "View worksheet PDF"}
        </PdfViewButton>
        <a
          href={worksheet}
          download
          className="flex min-h-11 items-center gap-2 text-sm font-medium underline underline-offset-4"
        >
          <Download size={16} />
          {fr
            ? "Fiche PDF avec corrigé · 8 exercices"
            : "Offline worksheet and answers · 8 questions (PDF)"}
        </a>
      </div>
    </section>
  );
}
