import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";
import type { StructuralQuestionProgress } from "@/hooks/use-structural-progress";

export function dayInCameroon(time: number) {
  return new Date(time + 3600000).toISOString().slice(0, 10);
}
export function weeklyCounts(items: StructuralQuestionProgress[], now: number) {
  const recent = items.filter((x) => {
    const date = Date.parse(x.completedAt ?? x.updatedAt);
    return date <= now && date > now - 7 * 86400000;
  });
  return {
    pass: recent.filter((x) => x.status === "passed").length,
    review: recent.filter((x) => x.status === "failed").length,
  };
}

export function ExamPlan({
  fr,
  items,
  userId,
}: {
  fr: boolean;
  items: StructuralQuestionProgress[];
  userId: string;
}) {
  const key = "studyspark.exam." + userId;
  const [date, setDate] = useState("");
  const [now, setNow] = useState<number>();
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60000);
    try {
      setDate(localStorage.getItem(key) ?? "");
    } catch {
      setSaved(false);
    }
    return () => clearInterval(id);
  }, [key]);
  if (!now) return null;
  const today = dayInCameroon(now);
  const days = (Date.parse(date) - Date.parse(today)) / 86400000;
  const { pass, review } = weeklyCounts(items, now);
  const plan = fr
    ? [
        "Choisis un chapitre difficile et tente cinq questions sans aide.",
        "Vérifie les réponses et explique chaque erreur par écrit.",
        "Révise la méthode qui te coûte le plus de points.",
        "Résous un exercice rédigé en détaillant les étapes.",
        "Mélange deux chapitres pendant 20 minutes.",
        "Refais les questions manquées sans regarder les corrigés.",
        "Compare tes résultats et choisis la priorité suivante.",
      ]
    : [
        "Pick a difficult topic and try five questions without notes.",
        "Check the answers and write down why each mistake happened.",
        "Review the method that cost you the most marks.",
        "Show each step of one structured problem.",
        "Mix two topics in a 20-minute practice session.",
        "Retry missed questions without looking at the solutions.",
        "Compare your results and choose next week’s priority.",
      ];
  const message = fr
    ? `StudySpark · Mes 7 derniers jours. Questions autoévaluées comme réussies : ${pass}. À revoir : ${review}. Chaque question compte une fois. Prochaine étape : ${review ? "corriger mes erreurs" : "essayer un autre exercice"}.`
    : `StudySpark · My last 7 days. I marked ${pass} questions as passed and ${review} for review. Each question counts once. Next I’ll ${review ? "retry the mistakes" : "try a new exercise"}.`;
  return (
    <details className="rounded-xl border bg-card p-4 sm:p-6">
      <summary className="cursor-pointer font-semibold">
        {fr ? "Mon examen et mon bilan de la semaine" : "Exam planner and weekly progress"}
        {Number.isFinite(days) && days >= 0 && (
          <span className="ml-2 text-sm">
            {days === 0 ? (fr ? "Aujourd’hui" : "Today") : fr ? `J − ${days}` : `${days} days left`}
          </span>
        )}
      </summary>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div>
          <label className="block text-sm">
            {fr
              ? "Date de ton examen selon le calendrier officiel"
              : "Your exam date from the official timetable"}
            <input
              type="date"
              min={today}
              value={date}
              className="my-2 block max-w-full rounded-lg border bg-background p-2"
              onChange={(e) => {
                const v = e.target.value;
                setDate(v);
                try {
                  if (v) localStorage.setItem(key, v);
                  else localStorage.removeItem(key);
                  setSaved(true);
                } catch {
                  setSaved(false);
                }
              }}
            />
          </label>
          <small>
            {saved
              ? fr
                ? "Sur cet appareil uniquement."
                : "On this device only."
              : fr
                ? "Enregistrement impossible."
                : "Could not save your date."}
          </small>
          {days < 0 ? (
            <p>{fr ? "Choisis la prochaine date." : "Choose your next exam date."}</p>
          ) : days === 0 ? (
            <p>
              {fr
                ? "Vérifie tes documents et le matériel nécessaire."
                : "Check your exam documents and equipment."}
            </p>
          ) : (
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
              {plan.slice(0, Number.isFinite(days) ? days : 7).map((task) => (
                <li key={task}>{task}</li>
              ))}
            </ol>
          )}
        </div>
        <div>
          <h3 className="font-semibold">
            {fr ? "Bilan à partager avec un parent" : "Progress to share with a parent"}
          </h3>
          <p className="my-3 rounded-lg bg-muted p-4 text-sm">{message}</p>
          <p className="mb-3 text-sm">
            {fr
              ? "Seule ta dernière évaluation par question est comptée. Choisis le destinataire dans WhatsApp."
              : "Based on your latest self-mark per question. Choose the recipient in WhatsApp."}
          </p>
          <a
            className="font-semibold underline"
            href={"https://wa.me/?text=" + encodeURIComponent(message)}
            rel="noreferrer"
            target="_blank"
            onClick={() => track({ name: "summary_share", props: { fr } })}
          >
            {fr ? "Ouvrir WhatsApp" : "Open WhatsApp"}
          </a>
        </div>
      </div>
    </details>
  );
}
