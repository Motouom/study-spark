import { createFileRoute } from "@tanstack/react-router";
import {
  aiConfigured,
  fallbackLearningPath,
  generateAiText,
  logAiFailure,
  parseAiLearningPath,
} from "@/lib/ai";
import { getAuthenticatedSupabase, getAuthenticatedUser } from "@/lib/server-supabase";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";

type DifficultyEntry = {
  id: string;
  title: string;
  subject: string;
  bestDepth: number;
  totalTimeSeconds: number;
  reviewCount: number;
  failedQuestions: number[];
  passedQuestions: number[];
  slowQuestions: { questionNumber: number; durationSeconds: number; status: string }[];
  averageQuestionSeconds: number;
  avgConfidence: number | null;
  difficultParts: string[];
  addToRevision: boolean;
  difficultyScore: number;
};

type LearningPathDocument = {
  id: string;
  title: string;
  subject: string;
};

type LearningPathDay = {
  day: number;
  title: string;
  paper: string;
  target: string;
  focus: string;
};

const GENERIC_AI_PLAN_PATTERN =
  /\b(progress dashboard|data tracking|state management|visualization|widget configuration|trend analysis|system synthesis|dashboard impact|ui components|caching strategies|lazy loading)\b/i;

function normalizePaperName(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function validateAiLearningPath(days: LearningPathDay[], fixedDays: LearningPathDay[]) {
  if (days.length !== fixedDays.length) {
    throw new Error(`AI returned ${days.length} days instead of ${fixedDays.length}.`);
  }

  const genericMatches = days.filter((day) =>
    GENERIC_AI_PLAN_PATTERN.test(`${day.title} ${day.paper} ${day.target} ${day.focus}`),
  );
  if (genericMatches.length > 0) {
    throw new Error(
      "AI returned a generic dashboard/product plan instead of a learner study plan.",
    );
  }

  days.forEach((day, index) => {
    const expectedPaper = normalizePaperName(fixedDays[index]?.paper ?? "");
    const actualPaper = normalizePaperName(day.paper);
    if (!expectedPaper || actualPaper !== expectedPaper) {
      throw new Error(
        `AI changed day ${index + 1} paper from "${expectedPaper}" to "${actualPaper}".`,
      );
    }
  });
}

async function listAllowedLearningPathDocuments(
  supabase: ReturnType<typeof getAuthenticatedSupabase>,
): Promise<LearningPathDocument[]> {
  const metaResult = await supabase.rpc("list_allowed_course_documents_meta");
  const documentsResult = metaResult.error
    ? await supabase.rpc("list_allowed_course_documents")
    : metaResult;

  if (documentsResult.error) {
    console.warn("AI learning path could not load allowed documents", documentsResult.error);
    return [];
  }

  return ((documentsResult.data ?? []) as Record<string, unknown>[])
    .filter(
      (row) =>
        !row.content_kind ||
        row.content_kind === "paper" ||
        row.content_kind === "course" ||
        row.content_kind === "cheatsheet",
    )
    .map((row) => ({
      id: String(row.id),
      title: String(row.title ?? ""),
      subject: String(row.subject ?? ""),
    }))
    .filter((row) => row.id && row.title);
}

// Rank papers by how much difficulty the learner has shown in them: review
// marks, low reading depth, low self-reported confidence, and reflections
// flagged for revision. This is what makes the path difficulty-aware instead
// of random.
function buildDifficultyRanking(
  documents: { id: string; title: string; subject: string }[],
  sessions: {
    document_id: string;
    duration_seconds: number;
    max_scroll_percent: number;
    completed: boolean;
  }[],
  questionProgress: {
    document_id: string;
    question_number: number;
    status: string;
    duration_seconds: number | null;
  }[],
  checkpoints: { document_id: string; checkpoint_type: string }[],
  reflections: {
    document_id: string;
    confidence: number;
    difficult_parts: string | null;
    add_to_revision: boolean;
  }[],
): DifficultyEntry[] {
  const entries = documents.map((document) => {
    const docSessions = sessions.filter((session) => session.document_id === document.id);
    const docQuestions = questionProgress.filter((item) => item.document_id === document.id);
    const timedQuestions = docQuestions.filter((item) => Number(item.duration_seconds ?? 0) > 0);
    const averageQuestionSeconds =
      timedQuestions.length > 0
        ? Math.round(
            timedQuestions.reduce((sum, item) => sum + Number(item.duration_seconds ?? 0), 0) /
              timedQuestions.length,
          )
        : 0;
    const slowThreshold = Math.max(600, averageQuestionSeconds * 1.5);
    const failedQuestions = docQuestions
      .filter((item) => item.status === "failed")
      .map((item) => Number(item.question_number))
      .sort((a, b) => a - b);
    const passedQuestions = docQuestions
      .filter((item) => item.status === "passed")
      .map((item) => Number(item.question_number))
      .sort((a, b) => a - b);
    const slowQuestions = timedQuestions
      .filter((item) => Number(item.duration_seconds ?? 0) >= slowThreshold)
      .sort((a, b) => Number(b.duration_seconds ?? 0) - Number(a.duration_seconds ?? 0))
      .slice(0, 5)
      .map((item) => ({
        questionNumber: Number(item.question_number),
        durationSeconds: Number(item.duration_seconds ?? 0),
        status: String(item.status),
      }));
    const bestDepth =
      docSessions.length > 0
        ? Math.max(...docSessions.map((session) => Number(session.max_scroll_percent ?? 0)))
        : 0;
    const totalTimeSeconds = docSessions.reduce(
      (sum, session) => sum + Number(session.duration_seconds ?? 0),
      0,
    );
    const reviewCount = checkpoints.filter(
      (checkpoint) =>
        checkpoint.document_id === document.id && checkpoint.checkpoint_type === "review",
    ).length;
    const docReflections = reflections.filter(
      (reflection) => reflection.document_id === document.id,
    );
    const avgConfidence =
      docReflections.length > 0
        ? docReflections.reduce((sum, reflection) => sum + Number(reflection.confidence ?? 0), 0) /
          docReflections.length
        : null;
    const difficultParts = [
      ...new Set(
        docReflections
          .map((reflection) => String(reflection.difficult_parts ?? "").trim())
          .filter(Boolean),
      ),
    ].slice(0, 3);
    const addToRevision = docReflections.some((reflection) => reflection.add_to_revision);

    let score = 0;
    score += failedQuestions.length * 5;
    score += slowQuestions.length * 2;
    score +=
      passedQuestions.length > 0 ? Math.max(0, failedQuestions.length / passedQuestions.length) : 0;
    score += reviewCount * 3;
    score += (100 - bestDepth) / 20;
    if (avgConfidence !== null) score += (5 - avgConfidence) * 2;
    if (addToRevision) score += 2;
    if (docSessions.length > 0 && bestDepth < 85) score += 2;

    return {
      id: document.id,
      title: String(document.title),
      subject: String(document.subject),
      bestDepth,
      totalTimeSeconds,
      reviewCount,
      failedQuestions,
      passedQuestions,
      slowQuestions,
      averageQuestionSeconds,
      avgConfidence: avgConfidence === null ? null : Math.round(avgConfidence * 10) / 10,
      difficultParts,
      addToRevision,
      difficultyScore: Math.round(score * 10) / 10,
    };
  });

  return entries
    .filter(
      (entry) =>
        entry.failedQuestions.length > 0 ||
        entry.slowQuestions.length > 0 ||
        entry.reviewCount > 0 ||
        entry.difficultyScore > 0,
    )
    .sort((a, b) => b.difficultyScore - a.difficultyScore);
}

export const Route = createFileRoute("/api/ai/learning-path")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await getAuthenticatedUser(request);
          const limiter = await rateLimit(`ai:learning-path:${user.id}`, 10, 60 * 60 * 1000);
          if (!limiter.allowed) return rateLimitResponse(limiter.retryAfterSeconds);
          const supabase = getAuthenticatedSupabase(request);

          const [
            { data: profile },
            { data: sessions },
            { data: checkpoints },
            { data: reflections },
            { data: questionProgress },
            documents,
          ] = await Promise.all([
            supabase
              .from("student_profiles")
              .select("name,class_level,series,subjects,plan,premium_until")
              .eq("user_id", user.id)
              .maybeSingle(),
            supabase
              .from("paper_study_sessions")
              .select("document_id,duration_seconds,max_scroll_percent,completed,updated_at")
              .eq("user_id", user.id)
              .order("updated_at", { ascending: false }),
            supabase
              .from("paper_study_checkpoints")
              .select("document_id,checkpoint_type,scroll_percent,created_at")
              .eq("user_id", user.id)
              .order("created_at", { ascending: false }),
            supabase
              .from("paper_study_reflections")
              .select("document_id,confidence,difficult_parts,add_to_revision,updated_at")
              .eq("user_id", user.id)
              .order("updated_at", { ascending: false }),
            supabase
              .from("structural_question_progress")
              .select("document_id,question_number,status,duration_seconds,updated_at")
              .eq("user_id", user.id)
              .order("updated_at", { ascending: false }),
            listAllowedLearningPathDocuments(supabase),
          ]);

          const documentsById = new Map((documents ?? []).map((item) => [item.id, item]));
          const profileSubjects = new Set((profile?.subjects ?? []) as string[]);

          // Learning paths are a Premium feature — enforce server-side, not
          // just in the UI.
          const plan = String(profile?.plan ?? "free");
          const premiumUntil = profile?.premium_until
            ? new Date(String(profile.premium_until))
            : null;
          const isPremium =
            plan === "premium" && (!premiumUntil || premiumUntil.getTime() > Date.now());
          if (!isPremium) {
            return Response.json(
              { error: "Learning paths are a Premium feature." },
              { status: 403 },
            );
          }

          const matchingDocuments = (documents ?? []).filter(
            (document) =>
              profileSubjects.size === 0 || profileSubjects.has(String(document.subject)),
          );
          const sessionRows = sessions ?? [];
          const checkpointRows = checkpoints ?? [];
          const reflectionRows = reflections ?? [];
          const questionRows = questionProgress ?? [];
          const startedDocumentIds = new Set(sessionRows.map((item) => item.document_id));

          console.log(
            `[AI LearningPath] user=${user.id} Data: sessions=${sessionRows.length}, checkpoints=${checkpointRows.length}, reflections=${reflectionRows.length}, questions=${questionRows.length}, docs=${matchingDocuments.length}`,
          );
          console.log(`[AI LearningPath] user=${user.id} Profile subjects:`, [...profileSubjects]);
          console.log(`[AI LearningPath] user=${user.id} Doc subjects:`, [
            ...new Set(matchingDocuments.map((d) => d.subject)),
          ]);

          // If subject filter yields nothing, fall back to all documents so the path still works
          const docsForRanking =
            matchingDocuments.length > 0 ? matchingDocuments : (documents ?? []);

          const difficultyRanking = buildDifficultyRanking(
            docsForRanking,
            sessionRows,
            questionRows,
            checkpointRows,
            reflectionRows,
          );

          console.log(
            `[AI LearningPath] user=${user.id} difficultyRanking length: ${difficultyRanking.length}`,
          );
          if (difficultyRanking.length > 0) {
            console.log(
              `[AI LearningPath] user=${user.id} Top papers:`,
              difficultyRanking
                .slice(0, 3)
                .map((e) => ({ title: e.title, score: e.difficultyScore, depth: e.bestDepth })),
            );
          }

          const unfinishedPapers = difficultyRanking
            .filter((entry) => entry.bestDepth < 85)
            .slice(0, 4)
            .map((entry) => entry.title);
          const docsForPapers =
            matchingDocuments.length > 0 ? matchingDocuments : (documents ?? []);
          const nextPapers = docsForPapers
            .filter((document) => !startedDocumentIds.has(document.id))
            .slice(0, 5)
            .map((document) => String(document.title));
          const subjectReviewSignals = new Map<string, number>();
          for (const item of checkpointRows) {
            if (item.checkpoint_type !== "review") continue;
            const document = docsForPapers.find((candidate) => candidate.id === item.document_id);
            if (!document) continue;
            subjectReviewSignals.set(
              String(document.subject),
              (subjectReviewSignals.get(String(document.subject)) ?? 0) + 1,
            );
          }
          for (const item of questionRows) {
            if (item.status !== "failed") continue;
            const document = docsForPapers.find((candidate) => candidate.id === item.document_id);
            if (!document) continue;
            subjectReviewSignals.set(
              String(document.subject),
              (subjectReviewSignals.get(String(document.subject)) ?? 0) + 2,
            );
          }
          const weakestSubjects = [...subjectReviewSignals.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([subject]) => subject);

          // Build deterministic 7-day plan from actual data (hardest-first)
          function buildDeterministicDays(): {
            day: number;
            title: string;
            paper: string;
            target: string;
            focus: string;
          }[] {
            const days: {
              day: number;
              title: string;
              paper: string;
              target: string;
              focus: string;
            }[] = [];
            const ranked = difficultyRanking;
            const fresh = nextPapers;
            let rankIdx = 0;
            let freshIdx = 0;

            // Fallback: if difficultyRanking is empty, use user's recent sessions as papers
            const sessionPaperTitles = sessionRows
              .map((s) => documentsById.get(s.document_id)?.title)
              .filter((t): t is string => Boolean(t));
            const sessionPapers = [...new Set(sessionPaperTitles)]; // dedupe while preserving order
            let sessionIdx = 0;

            console.log(
              `[AI LearningPath] buildDeterministicDays: ranked=${ranked.length}, fresh=${fresh.length}, sessionPapers=${sessionPapers.length}`,
            );
            if (sessionPapers.length > 0) {
              console.log(`[AI LearningPath] sessionPapers:`, sessionPapers.slice(0, 5));
            }

            const getPaper = (): string => {
              if (rankIdx < ranked.length) return ranked[rankIdx++].title;
              if (freshIdx < fresh.length) return fresh[freshIdx++];
              if (sessionIdx < sessionPapers.length) return sessionPapers[sessionIdx++];
              return "Selected StudySpark paper";
            };

            const getFailedText = (entry: DifficultyEntry): string => {
              if (entry.failedQuestions.length > 0) {
                return `Redo failed questions Q${entry.failedQuestions
                  .slice(0, 6)
                  .join(
                    ", Q",
                  )} in the assigned paper, then mark each one Passed or Failed after checking your method.`;
              }
              if (entry.slowQuestions.length > 0) {
                return `Retry slow questions Q${entry.slowQuestions
                  .map((s) => s.questionNumber)
                  .slice(0, 5)
                  .join(
                    ", Q",
                  )} under timed conditions, then compare your working with the key formula or method.`;
              }
              if (entry.reviewCount > 0) {
                return `Reopen the ${entry.reviewCount} checkpoint${entry.reviewCount > 1 ? "s" : ""} you marked Need review and rewrite the missing steps before moving on.`;
              }
              return `Complete the assigned paper from ${entry.bestDepth}% progress, marking difficult questions as Need review instead of relying on scroll depth.`;
            };

            const getFocusText = (entry: DifficultyEntry): string => {
              if (entry.difficultParts.length > 0)
                return `Focus first on ${entry.difficultParts.join("; ")}, then add one clear correction note before marking the topic Understood.`;
              if (entry.failedQuestions.length > 0) {
                return `For Q${entry.failedQuestions.slice(0, 4).join(", Q")}, write the corrected formula, substitution, and final answer before changing the status.`;
              }
              if (entry.avgConfidence !== null && entry.avgConfidence < 3) {
                return `Confidence was ${entry.avgConfidence}/5, so rebuild the topic with one slow worked example before attempting timed practice.`;
              }
              return `Read actively, pause at every confusing paragraph or formula, and mark only the parts that truly need review.`;
            };

            // Day 1-3: attack weakest papers (hardest first)
            for (let d = 1; d <= 3; d++) {
              const paper = getPaper();
              const entry = ranked.find((e) => e.title === paper);
              days.push({
                day: d,
                title: entry
                  ? `Target the weakest ${entry.subject} paper`
                  : "Start a fresh StudySpark paper",
                paper,
                target: entry
                  ? getFailedText(entry)
                  : "Study the full paper once, answer each available question, and mark confusing parts as Need review for the next session.",
                focus: entry
                  ? getFocusText(entry)
                  : "Build understanding before speed by writing the main formula, definition, or method beside each hard section.",
              });
            }

            // Day 4: error-log revision (revisit the absolute weakest)
            const weakest = ranked[0];
            days.push({
              day: 4,
              title: weakest ? `Repair the ${weakest.subject} error log` : "Review your mistakes",
              paper: weakest?.title ?? getPaper(),
              target: weakest
                ? `Correct every failed question from this paper, then leave the question Failed until your full method is clean.`
                : "Review every question or topic you marked this week and separate true mistakes from simple missing notes.",
              focus:
                weakest && weakest.failedQuestions.length > 0
                  ? `Write the corrected method beside Q${weakest.failedQuestions.slice(0, 4).join(", Q")} and repeat without looking before marking Passed.`
                  : "Compare your answers with the content, rewrite weak steps, and mark only corrected items as Understood.",
            });

            // Day 5: next weakest or fresh paper
            const paper5 = getPaper();
            const entry5 = ranked.find((e) => e.title === paper5);
            days.push({
              day: 5,
              title: entry5 ? `Continue the next ${entry5.subject} gap` : "Open a new paper",
              paper: paper5,
              target: entry5
                ? getFailedText(entry5)
                : "Study the full paper, answer what you can, and mark uncertain sections so the next path has real evidence.",
              focus: entry5
                ? getFocusText(entry5)
                : "Build understanding before speed by summarizing each topic in your own words after reading.",
            });

            // Day 6: mixed review across all weak areas
            days.push({
              day: 6,
              title: "Mixed review",
              paper: weakest?.title ?? getPaper(),
              target:
                "Review up to eight marked questions across your weakest papers and update each one to Passed or Failed honestly.",
              focus:
                "Look for repeated errors in formulas, definitions, diagrams, or timing, then choose one pattern to fix first.",
            });

            // Day 7: weekly checkpoint
            days.push({
              day: 7,
              title: "Weekly checkpoint",
              paper: weakest?.title ?? sessionPapers[0] ?? fresh[0] ?? "Selected StudySpark paper",
              target: weakest
                ? "Re-mark the hardest questions from this paper after a fresh attempt, using Passed only for complete answers."
                : "Review this week's marked questions and topics, then choose the next paper from the weakest remaining subject.",
              focus:
                weakest && weakest.failedQuestions.length > 0
                  ? `Use Q${weakest.failedQuestions.slice(0, 4).join(", Q")} to choose next week's first revision block and avoid random planning.`
                  : "Choose next week's first revision block from the weakest subject, not from what looks easiest.",
            });

            return days;
          }

          const deterministicDays = buildDeterministicDays();
          if (new URL(request.url).searchParams.get("mode") === "plan")
            return Response.json({ days: deterministicDays, source: "fallback" });

          const fallback = fallbackLearningPath({
            weakestSubjects,
            difficultyRanking,
            nextPapers,
          });
          if (!aiConfigured()) {
            logAiFailure("ai.learning_path.fallback", new Error("AI is not configured."), {
              userId: user.id,
            });
            return Response.json({
              days: deterministicDays,
              source: "fallback",
              message:
                "StudySpark used your question outcomes and study history to build a local learning path.",
            });
          }

          // Use AI ONLY to enrich the text — paper assignments are fixed
          try {
            let days = null as ReturnType<typeof parseAiLearningPath> | null;
            let lastAiError: unknown = null;

            for (let attempt = 1; attempt <= 1; attempt++) {
              try {
                console.log(
                  `[AI LearningPath] user=${user.id} — invoking generateAiText for enrichment attempt ${attempt}...`,
                );
                const planText = await generateAiText({
                  system: [
                    "You are StudySpark's Cameroon exam revision planner.",
                    "Rewrite only the title, target, and focus text for the fixed 7-day plan.",
                    "Never create product-management, dashboard, UI, software, or analytics topics.",
                    "Every item must be about studying the assigned Cameroon exam paper/topic.",
                    "Keep each paper value exactly identical to fixedDays[index].paper.",
                    "Use only real StudySpark actions: open the assigned paper/course/cheatsheet, redo Passed/Failed questions, mark Need review, mark Understood, use review marks, and revisit the learning path.",
                    "Do not mention official solutions, flashcards, exam mode, notifications, teacher review, or features not provided in the input.",
                    "Write specific target and focus text of 14 to 28 words each, not generic one-line labels.",
                    'Return only valid JSON shaped as {"days":[...]}.',
                    "Do not add prose, markdown fences, comments, safety classifications, or explanations.",
                  ].join(" "),
                  prompt: JSON.stringify({
                    fixedDays: deterministicDays.map((d) => ({
                      day: d.day,
                      title: d.title,
                      paper: d.paper,
                      target: d.target,
                      focus: d.focus,
                      subject:
                        difficultyRanking.find((e) => e.title === d.paper)?.subject ??
                        weakestSubjects[0] ??
                        "selected subject",
                      failedQ:
                        difficultyRanking
                          .find((e) => e.title === d.paper)
                          ?.failedQuestions.slice(0, 3) ?? [],
                      slowQ:
                        difficultyRanking
                          .find((e) => e.title === d.paper)
                          ?.slowQuestions.map((q) => q.questionNumber)
                          .slice(0, 3) ?? [],
                      reviews: difficultyRanking.find((e) => e.title === d.paper)?.reviewCount ?? 0,
                    })),
                    instruction:
                      'Return compact JSON only: {"days":[{"day":1,"title":"...","paper":"EXACT_PAPER_NAME","target":"...","focus":"..."}]}. The paper fields must match the fixedDays paper values exactly. Titles should be concrete. Targets and focuses must be 14-28 words each, practical, learner-facing, and limited to real StudySpark actions such as redoing failed questions, marking Need review, marking Understood, timed practice, or completing the assigned paper.',
                  }),
                  maxTokens: 1400,
                  deadline: Date.now() + 12000,
                });
                console.log(`[AI LearningPath] user=${user.id} — generateAiText succeeded.`);
                days = parseAiLearningPath(planText).map((day, index) => {
                  const expectedPaper = deterministicDays[index]?.paper ?? day.paper;
                  if (day.paper !== expectedPaper) {
                    console.log(
                      `[AI LearningPath] Forced paper back from "${day.paper}" to "${expectedPaper}" before validation`,
                    );
                  }
                  return {
                    ...day,
                    day: deterministicDays[index]?.day ?? day.day,
                    paper: expectedPaper,
                  };
                });
                validateAiLearningPath(days, deterministicDays);
                break;
              } catch (parseOrProviderError) {
                lastAiError = parseOrProviderError;
                logAiFailure("ai.learning_path.enrichment_attempt_failed", parseOrProviderError, {
                  userId: user.id,
                  attempt,
                });
              }
            }

            if (!days) {
              throw lastAiError ?? new Error("AI enrichment returned no usable days.");
            }

            return Response.json({ days, source: "ai" });
          } catch (aiError) {
            console.error(`[AI LearningPath] user=${user.id} — generateAiText FAILED:`, aiError);
            logAiFailure("ai.learning_path.provider_failed", aiError, { userId: user.id });
            // Always return the deterministic plan (never the old generic fallback)
            return Response.json({
              days: deterministicDays,
              source: "fallback",
              message:
                "AI enrichment failed, so StudySpark used your actual study data to build a focused plan.",
            });
          }
        } catch (error) {
          if (error instanceof Response) return error;
          console.error("AI learning path failed", error);
          return Response.json(
            {
              error:
                "Learning path could not be prepared right now. Please try again after a moment.",
            },
            { status: 500 },
          );
        }
      },
    },
  },
});
