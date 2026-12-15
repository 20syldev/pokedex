import { useCallback, useEffect, useMemo, useState } from "react";

import { useCollection } from "@/hooks/useCollection";
import { useQuizPrefs } from "@/hooks/useQuizPrefs";
import { artworkUrl } from "@/lib/constants";
import {
    answerReward,
    createSession,
    EMPTY_PROGRESS,
    QUIZ_ROUNDS,
    type QuizDifficultyId,
    type QuizEntry,
    type QuizOutcome,
    type QuizProgress,
    type QuizQuestion,
    quizReward,
    recordAnswer,
} from "@/lib/quiz";

export interface QuizAnswer {
    pickedId: number | null;
    outcome: QuizOutcome;
}

interface Session {
    difficulty: QuizDifficultyId;
    timer: boolean;
    questions: QuizQuestion[];
    index: number;
    answers: QuizAnswer[];
    progress: QuizProgress;
}

/**
 * Runs a quiz session: draws the questions, records answers, credits coins and marks Pokemon as seen.
 *
 * Coins are credited right after each answer, one per good answer and the perfect bonus on the
 * last one, so leaving early never loses a reward. Every revealed Pokemon is marked as seen, right
 * or wrong. The session lives in memory only, the best score is the one thing saved.
 *
 * @param entries - Compact list of every Pokemon, used for the questions and the distractors
 * @returns phase ("setup", "playing" or "done"), question, result (null until the question is answered), index, total, progress, reward, difficulty, timer, answers, questions plus start(difficulty, timer), answer(pickedId or null for a timeout), next(), restart() and quit()
 */
export function useQuiz(entries: readonly QuizEntry[]) {
    const [session, setSession] = useState<Session | null>(null);
    const collection = useCollection();
    const prefs = useQuizPrefs();

    const { addCoins, markSeen } = collection;
    const { saveScore } = prefs;

    const start = useCallback(
        (difficulty: QuizDifficultyId, timer: boolean) => {
            setSession({
                difficulty,
                timer,
                questions: createSession(entries, difficulty, QUIZ_ROUNDS, Math.random),
                index: 0,
                answers: [],
                progress: EMPTY_PROGRESS,
            });
        },
        [entries],
    );

    const answer = useCallback(
        (pickedId: number | null) => {
            if (!session || session.answers.length > session.index) return;

            const question = session.questions[session.index];
            const correct = pickedId === question.answer.id;
            const outcome: QuizOutcome = correct
                ? "correct"
                : pickedId === null
                  ? "timeout"
                  : "wrong";
            const progress = recordAnswer(session.progress, correct);
            const coins = answerReward(correct, progress, session.questions.length);

            if (coins > 0) addCoins(coins);

            markSeen(question.answer.id);

            if (progress.answered === session.questions.length) {
                saveScore(session.difficulty, progress.correct);
            }

            setSession({
                ...session,
                progress,
                answers: [...session.answers, { pickedId, outcome }],
            });
        },
        [session, addCoins, markSeen, saveScore],
    );

    const next = useCallback(() => {
        setSession((current) =>
            current && current.answers.length > current.index
                ? { ...current, index: current.index + 1 }
                : current,
        );
    }, []);

    const restart = useCallback(() => {
        if (session) start(session.difficulty, session.timer);
    }, [session, start]);

    const quit = useCallback(() => setSession(null), []);

    const upcomingId = session?.questions[session.index + 1]?.answer.id;

    useEffect(() => {
        // Warms the cache of the next artwork so the next silhouette appears at once
        if (upcomingId !== undefined) new window.Image().src = artworkUrl(upcomingId);
    }, [upcomingId]);

    return useMemo(() => {
        const total = session?.questions.length ?? 0;
        const index = session?.index ?? 0;
        const done = session !== null && index >= total;

        return {
            phase:
                session === null
                    ? ("setup" as const)
                    : done
                      ? ("done" as const)
                      : ("playing" as const),
            question: session && !done ? session.questions[index] : null,
            result: session?.answers[index] ?? null,
            index,
            total,
            progress: session?.progress ?? EMPTY_PROGRESS,
            reward: quizReward(session?.progress.correct ?? 0, total),
            difficulty: session?.difficulty ?? null,
            timer: session?.timer ?? false,
            answers: session?.answers ?? [],
            questions: session?.questions ?? [],
            start,
            answer,
            next,
            restart,
            quit,
        };
    }, [session, start, answer, next, restart, quit]);
}
