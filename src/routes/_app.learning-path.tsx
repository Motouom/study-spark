import { useI18n } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "./_app";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PremiumGate } from "@/components/PremiumGate";
import { useStudyContent } from "@/hooks/use-study-content";
import { useStudyProfile } from "@/hooks/use-study-profile";
import { countStructuralQuestions, formatDuration } from "@/hooks/use-structural-progress";
import { usePaperStudyOverview } from "@/hooks/use-paper-study-progress";
import { ArrowRight, Brain, Clock, FileText, Target, TrendingUp } from "lucide-react";
import { useAiActions } from "@/hooks/use-ai-actions";
import type { AiLearningPathDay } from "@/hooks/use-ai-actions";
import { useState } from "react";

export const Route = createFileRoute("/_app/learning-path")({
  head: () => ({ meta: [{ title: "Learning path — StudySpark" }] }),
  component: LearningPathPage,
});

function normalizeTitle(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function LearningPathPage() {
  const fr = useI18n().locale === "fr";
  const { profile } = useStudyProfile();
  const content = useStudyContent(profile, { summary: true });
  const progress = usePaperStudyOverview();
  const ai = useAiActions();
  const [aiPath, setAiPath] = useState<{
    days: AiLearningPathDay[];
    source: "ai" | "fallback";
    message?: string;
  } | null>(null);
  const startedIds = new Set(progress.sessions.map((item) => item.documentId));
  const reviewDocumentIds = new Set([
    ...progress.checkpoints
      .filter((item) => item.checkpointType === "review")
      .map((item) => item.documentId),
  ]);
  const weakest = [
    ...new Set(
      content.documents
        .filter((document) => reviewDocumentIds.has(document.id))
        .map((document) => document.subject),
    ),
  ]
    .slice(0, 4)
    .map((subject) => {
      const subjectDocuments = content.documents.filter((document) => document.subject === subject);
      const subjectReflections = progress.reflections.filter((reflection) =>
        subjectDocuments.some((document) => document.id === reflection.documentId),
      );
      const avgConfidence =
        subjectReflections.length > 0
          ? Math.round(
              (subjectReflections.reduce((sum, item) => sum + item.confidence, 0) /
                subjectReflections.length) *
                10,
            ) / 10
          : null;
      return {
        subject,
        reviewCount: progress.checkpoints.filter(
          (item) =>
            item.checkpointType === "review" &&
            content.documents.some(
              (document) => document.id === item.documentId && document.subject === subject,
            ),
        ).length,
        avgConfidence,
      };
    });
  const unfinishedStarted = content.documents
    .filter((document) => startedIds.has(document.id))
    .map((document) => {
      const sessions = progress.sessions.filter((item) => item.documentId === document.id);
      const bestDepth = Math.max(...sessions.map((item) => item.maxScrollPercent), 0);
      const totalTime = sessions.reduce((sum, item) => sum + item.durationSeconds, 0);
      const reviewCount = progress.checkpoints.filter(
        (item) => item.documentId === document.id && item.checkpointType === "review",
      ).length;
      const reflections = progress.reflections.filter((item) => item.documentId === document.id);
      const avgConfidence =
        reflections.length > 0
          ? Math.round(
              (reflections.reduce((sum, item) => sum + item.confidence, 0) / reflections.length) *
                10,
            ) / 10
          : null;
      const difficultParts = [
        ...new Set(
          reflections
            .map((item) => item.difficultParts?.trim())
            .filter((part): part is string => Boolean(part)),
        ),
      ].slice(0, 2);
      return {
        document,
        bestDepth,
        totalTime,
        reviewCount,
        avgConfidence,
        difficultParts,
        completion: bestDepth,
      };
    })
    .filter((item) => item.completion < 85 || item.reviewCount > 0)
    .sort((a, b) => b.reviewCount - a.reviewCount || a.bestDepth - b.bestDepth)
    .slice(0, 3);
  const nextPapers = content.documents
    .filter((document) => !document.isLocked && !startedIds.has(document.id))
    .slice(0, 4);
  const weeklyTarget = Math.max(12, Math.min(40, (profile?.subjects.length ?? 1) * 8));
  const markedThisWeek = progress.sessions.filter((item) => {
    const updated = new Date(item.startedAt);
    const start = new Date();
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return updated >= start;
  }).length;
  const weeklyPercent = Math.min(100, Math.round((markedThisWeek / weeklyTarget) * 100));
  const documentsByTitle = new Map(
    content.documents.map((document) => [normalizeTitle(document.title), document]),
  );

  function findPathDocument(paperTitle: string) {
    const normalized = normalizeTitle(paperTitle);
    if (!normalized) return null;
    const exact = documentsByTitle.get(normalized);
    if (exact) return exact;
    return (
      content.documents.find((document) => {
        const documentTitle = normalizeTitle(document.title);
        return documentTitle.includes(normalized) || normalized.includes(documentTitle);
      }) ?? null
    );
  }

  return (
    <>
      <PageHeader
        title={fr ? "Parcours de révision" : "Learning path"}
        description={
          fr
            ? "Tes séances et tes révisions guident ce parcours."
            : "A revision plan based on your study history."
        }
      />
      <div className="px-4 py-6 md:px-10 md:py-8">
        <PremiumGate
          title="Premium learning path"
          description="Upgrade to get prioritized papers, weak-area guidance, and a structured revision order."
        >
          <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
            <section className="min-w-0 space-y-5">
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Brain className="h-5 w-5" />
                      <h2 className="text-base font-medium">
                        {fr ? "Plan de révision" : "Study plan"}
                      </h2>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {fr
                        ? "Crée ton plan sur sept jours, puis affine-le avec l’IA."
                        : "Build a seven-day plan, then optionally refine it with AI."}
                    </p>
                  </div>
                  <Button
                    type="button"
                    disabled={ai.loading === "learning-path"}
                    onClick={async () => {
                      try {
                        const result = await ai.generateLearningPath(Boolean(aiPath));
                        setAiPath({
                          days: result.days,
                          source: result.source,
                          message: result.message,
                        });
                      } catch {
                        // Keep the usable plan on enrichment failure.
                      }
                    }}
                  >
                    <Brain className="mr-1.5 h-4 w-4" />
                    {ai.loading === "learning-path"
                      ? fr
                        ? "Préparation…"
                        : "Preparing…"
                      : aiPath
                        ? fr
                          ? "Affiner avec l’IA"
                          : "Refine with AI"
                        : fr
                          ? "Créer un plan"
                          : "Generate plan"}
                  </Button>
                </div>
                {ai.error && (
                  <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                    {ai.error}
                  </p>
                )}
                {aiPath && (
                  <div className="mt-4 rounded-lg border border-border bg-secondary/20 p-3">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div className="text-xs uppercase tracking-wider text-muted-foreground">
                        {aiPath.source === "ai" ? (fr ? "Avec IA" : "AI enhanced") : "StudySpark"}
                      </div>
                      <Badge variant="secondary">7 days</Badge>
                    </div>
                    {aiPath.source === "fallback" && aiPath.message && (
                      <p className="mb-3 rounded-lg border border-border bg-background/60 p-3 text-xs text-muted-foreground">
                        {aiPath.message}
                      </p>
                    )}
                    <p className="mb-3 text-xs text-muted-foreground">
                      Prioritized hardest-first from your review marks, reading depth, and
                      self-reported confidence.
                    </p>
                    <div className="grid gap-3 md:grid-cols-2">
                      {aiPath.days.map((day) => {
                        const document = findPathDocument(day.paper);
                        const card = (
                          <div className="h-full rounded-lg border border-border bg-card p-4 transition-colors hover:bg-secondary/35">
                            <div className="flex items-start gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-foreground font-display text-background">
                                {day.day}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <h3 className="text-sm font-medium">{day.title}</h3>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                      {day.paper}
                                    </p>
                                  </div>
                                  {document && (
                                    <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="mt-4 grid gap-2 text-xs leading-relaxed">
                              <div className="rounded-md bg-secondary/50 px-3 py-2">
                                <span className="font-medium">Target: </span>
                                <span className="text-muted-foreground">{day.target}</span>
                              </div>
                              <div className="rounded-md bg-secondary/50 px-3 py-2">
                                <span className="font-medium">Focus: </span>
                                <span className="text-muted-foreground">{day.focus}</span>
                              </div>
                            </div>
                          </div>
                        );

                        return document ? (
                          <Link
                            key={day.day}
                            to="/course/$documentId"
                            params={{ documentId: document.id }}
                            className="block h-full"
                          >
                            {card}
                          </Link>
                        ) : (
                          <div key={day.day}>{card}</div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 md:gap-3">
                <div className="rounded-xl border border-border bg-card p-3 md:p-4">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Target className="h-4 w-4" /> {fr ? "Objectif de la semaine" : "Weekly target"}
                  </div>
                  <div className="mt-2 font-display text-3xl">{weeklyPercent}%</div>
                  <p className="mt-1 text-[11px] text-muted-foreground md:text-xs">
                    {markedThisWeek} / {weeklyTarget} {fr ? "séances" : "sessions"}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-card p-3 md:p-4">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <FileText className="h-4 w-4" /> {fr ? "Documents actifs" : "Active materials"}
                  </div>
                  <div className="mt-2 font-display text-3xl">{unfinishedStarted.length}</div>
                  <p className="mt-1 text-[11px] text-muted-foreground md:text-xs">
                    {fr ? "à terminer ou revoir" : "to finish or review"}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-card p-3 md:p-4">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <TrendingUp className="h-4 w-4" /> {fr ? "Priorités" : "Focus subjects"}
                  </div>
                  <div className="mt-2 font-display text-3xl">{weakest.length}</div>
                  <p className="mt-1 text-[11px] text-muted-foreground md:text-xs">
                    {fr ? "par niveau de maîtrise" : "ranked by mastery"}
                  </p>
                </div>
              </div>

              {unfinishedStarted.length > 0 && (
                <div className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    <h2 className="text-base font-medium">
                      {fr ? "Reprendre ou revoir" : "Continue or review"}
                    </h2>
                  </div>
                  <div className="mt-4 space-y-3">
                    {unfinishedStarted.map((item) => (
                      <Link
                        key={item.document.id}
                        to="/course/$documentId"
                        params={{ documentId: item.document.id }}
                        className="block rounded-lg border border-border p-4 hover:bg-secondary/40"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-medium">{item.document.title}</div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {item.bestDepth}% {fr ? "parcouru" : "scrolled"} ·{" "}
                              {formatDuration(item.totalTime)} · {item.reviewCount}{" "}
                              {fr ? "à revoir" : "review marks"}
                              {item.avgConfidence !== null &&
                                ` · confidence ${item.avgConfidence}/5`}
                            </p>
                            {item.difficultParts.length > 0 && (
                              <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                                Difficult: {item.difficultParts.join("; ")}
                              </p>
                            )}
                          </div>
                          <Badge variant="secondary">
                            {item.reviewCount
                              ? fr
                                ? "À revoir"
                                : "Review"
                              : fr
                                ? "En cours"
                                : "In progress"}
                          </Badge>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center gap-2">
                  <Brain className="h-5 w-5" />
                  <h2 className="text-base font-medium">
                    {fr ? "À suivre" : "Recommended next materials"}
                  </h2>
                </div>
                <div className="mt-4 space-y-3">
                  {nextPapers.map((paper, index) => (
                    <Link
                      key={paper.id}
                      to="/course/$documentId"
                      params={{ documentId: paper.id }}
                      className="flex items-center justify-between rounded-lg border border-border p-4 hover:bg-secondary/40"
                    >
                      <div>
                        <Badge variant="secondary">Step {index + 1}</Badge>
                        <div className="mt-2 text-sm font-medium">{paper.title}</div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {paper.subject} ·{" "}
                          {paper.questionCount ?? countStructuralQuestions(paper.markdownContent)}{" "}
                          questions
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ))}
                  {nextPapers.length === 0 && (
                    <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                      No new unlocked papers match your current profile.
                    </p>
                  )}
                </div>
              </div>
            </section>
            <aside className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                <h2 className="text-base font-medium">
                  {fr ? "Points à revoir" : "Areas to review"}
                </h2>
              </div>
              <div className="mt-4 space-y-3">
                {weakest.map((item) => (
                  <div key={item.subject} className="rounded-lg bg-secondary/40 p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{item.subject}</span>
                      <span>{item.reviewCount} to review</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.avgConfidence !== null
                        ? `Average confidence ${item.avgConfidence}/5 from your reflections.`
                        : "Marked for review from reading checkpoints."}
                    </p>
                  </div>
                ))}
                {weakest.length === 0 && (
                  <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                    Use “Need review” while reading and your weak areas will appear here.
                  </p>
                )}
              </div>
              <Button asChild variant="outline" className="mt-4 w-full">
                <Link to="/dashboard">View dashboard</Link>
              </Button>
              <div className="mt-5 rounded-lg bg-secondary/40 p-3 text-xs text-muted-foreground">
                Recommended session: read one paper, mark confusing parts for review, then revisit
                those checkpoints.
              </div>
            </aside>
          </div>
        </PremiumGate>
      </div>
    </>
  );
}
