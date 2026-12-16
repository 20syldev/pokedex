import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { account, currentDay } from "@/hooks/useAccount";
import { useCollection } from "@/hooks/useCollection";
import { useElapsed } from "@/hooks/useElapsed";
import { useImageReady } from "@/hooks/useImageReady";
import { quizPrefsStore, useQuizPrefs } from "@/hooks/useQuizPrefs";
import { artworkUrl } from "@/lib/constants";
import { bestFor, EMPTY_PROGRESS, QUIZ_ROUNDS, type QuizOutcome } from "@/lib/quiz";
import type { QuizFact } from "@/lib/quizFacts";
import { createDailyQuestions, createQuestions, type GameQuestion } from "@/lib/quizQuestions";
import {
    answerValue,
    type CoinSource,
    coinSource,
    isEndless,
    isRunOver,
    type QuizRun,
    type QuizRunOptions,
    settleAnswer,
    startRun,
    timeAttackLeft,
} from "@/lib/quizRun";

export interface QuizAnswer {
    pickedId: number | null;
    outcome: QuizOutcome;
    coins: number;
}

interface Session {
    key: number;
    run: QuizRun;
    questions: GameQuestion[];
    index: number;
    answers: QuizAnswer[];
    previousBest: number;
    ended: boolean;
}

// Questions drawn at a time in the modes without a fixed length
const BATCH = 10;

/**
 * Runs a quiz session in any mode: draws the questions, keeps the clock of the time attack, settles
 * each answer, credits coins and marks Pokemon as seen.
 *
 * Coins are credited right after each answer, so leaving early never loses a reward. A member's
 * coins are sent to the server in batches, those of the daily challenge once, when the run ends. The
 * rules live in lib/quizRun, this hook only applies them. The session lives in memory, records and
 * daily limits are saved with the preferences. The time attack clock only runs while a question is
 * open and its picture is there.
 *
 * @param facts - Fact sheets of every Pokemon, built on the server
 * @returns phase ("setup", "playing" or "done"), key (changes with each run), run, question, result (null until answered), index, questions and answers so far, previousBest and best of the mode, timeLeft (time attack only, else null), ready, over, valueAt(secondsLeft) plus start(options), answer(pickedId or null, secondsLeft), next(), stop(), restart() and quit()
 */
export function useQuiz(facts: readonly QuizFact[]) {
    const [session, setSession] = useState<Session | null>(null);
    const keyRef = useRef(0);
    const { addCoins, markSeen } = useCollection();
    const { prefs } = useQuizPrefs();

    // The one place where quiz coins are credited
    const bank = useCallback(
        (source: CoinSource, coins: number) => {
            if (account.isMember()) account.earn(source, coins);
            else if (coins > 0) addCoins(coins);
        },
        [addCoins],
    );

    const run = session?.run ?? null;
    const question = session?.questions[session.index] ?? null;
    const answered = session !== null && session.answers.length > session.index;
    const timed = run?.mode === "timeAttack";

    const artwork = question?.kind === "silhouette" ? artworkUrl(question.subject.id) : "";
    const loaded = useImageReady(artwork);
    const ready = artwork === "" || loaded;

    const elapsed = useElapsed(
        timed && !session?.ended && !answered && ready,
        session?.key,
        run && timed ? timeAttackLeft(run, 0) : 0,
    );
    const timeLeft = run && timed ? timeAttackLeft(run, elapsed) : null;
    const done =
        session !== null &&
        (session.ended ||
            session.index >= session.questions.length ||
            (!answered && timeLeft === 0));

    const start = useCallback(
        (options: QuizRunOptions) => {
            const today = currentDay();
            const before = quizPrefsStore.getSnapshot();
            const opened = startRun(before, options, today);
            const { mode, difficulty } = opened.run;
            const count = isEndless(mode) ? BATCH : QUIZ_ROUNDS;

            if (opened.prefs !== before) quizPrefsStore.set(opened.prefs);

            keyRef.current += 1;
            setSession({
                key: keyRef.current,
                run: opened.run,
                questions:
                    mode === "daily"
                        ? createDailyQuestions(facts, today)
                        : createQuestions(facts, difficulty, count, Math.random),
                index: 0,
                answers: [],
                previousBest: bestFor(before, mode, difficulty),
                ended: false,
            });
        },
        [facts],
    );

    const answer = useCallback(
        (pickedId: number | null, secondsLeft: number) => {
            if (!session || !question || answered || done) return;

            const correct = pickedId === question.answerId;
            const outcome: QuizOutcome = correct
                ? "correct"
                : pickedId === null
                  ? "timeout"
                  : "wrong";
            const before = quizPrefsStore.getSnapshot();
            const settled = settleAnswer(
                before,
                session.run,
                { correct, secondsLeft },
                currentDay(),
            );

            if (settled.prefs !== before) quizPrefsStore.set(settled.prefs);

            // A replay of the daily challenge must not be sent, it would be refused
            if (session.run.rewarded) bank(coinSource(session.run.mode), settled.coins);
            markSeen(
                question.kind === "evolution"
                    ? [question.subject.id, question.answerId]
                    : question.subject.id,
            );
            setSession({
                ...session,
                run: settled.run,
                answers: [...session.answers, { pickedId, outcome, coins: settled.coins }],
            });
        },
        [session, question, answered, done, bank, markSeen],
    );

    const next = useCallback(() => {
        if (!session || !answered) return;

        if (isRunOver(session.run, elapsed)) {
            setSession({ ...session, ended: true });

            return;
        }

        const { questions, index } = session;
        const short = isEndless(session.run.mode) && index + 2 >= questions.length;
        const more = short
            ? createQuestions(facts, session.run.difficulty, BATCH, Math.random, questions)
            : [];

        setSession({ ...session, questions: [...questions, ...more], index: index + 1 });
    }, [session, answered, elapsed, facts]);

    const stop = useCallback(() => {
        setSession((current) =>
            current && current.answers.length > 0 ? { ...current, ended: true } : null,
        );
    }, []);

    const restart = useCallback(() => {
        if (session) start(session.run);
    }, [session, start]);

    const quit = useCallback(() => setSession(null), []);

    useEffect(() => {
        if (done) void account.endSession(["quiz", "records", "seen"]);
    }, [done]);

    useEffect(() => () => void account.endSession(["quiz", "records", "seen"]), []);

    const upcoming = session?.questions[session.index + 1];
    const upcomingId = upcoming?.subject.id;

    useEffect(() => {
        // Warms the cache of the next artwork so the next picture appears at once
        if (upcomingId !== undefined) new window.Image().src = artworkUrl(upcomingId);
    }, [upcomingId]);

    return useMemo(
        () => ({
            phase:
                session === null
                    ? ("setup" as const)
                    : done
                      ? ("done" as const)
                      : ("playing" as const),
            key: session?.key ?? 0,
            run,
            question: done ? null : question,
            result: session?.answers[session.index] ?? null,
            index: session?.index ?? 0,
            progress: run?.progress ?? EMPTY_PROGRESS,
            questions: session?.questions.slice(0, session.answers.length) ?? [],
            answers: session?.answers ?? [],
            previousBest: session?.previousBest ?? 0,
            best: run ? bestFor(prefs, run.mode, run.difficulty) : 0,
            timeLeft,
            ready,
            over: run ? isRunOver(run, elapsed) : false,
            valueAt: (secondsLeft: number) =>
                run ? answerValue(prefs, run, secondsLeft, currentDay()) : 0,
            start,
            answer,
            next,
            stop,
            restart,
            quit,
        }),
        [
            session,
            run,
            question,
            done,
            prefs,
            timeLeft,
            ready,
            elapsed,
            start,
            answer,
            next,
            stop,
            restart,
            quit,
        ],
    );
}
