"use client";

import { CircleCheck, CircleX, Coins, ExternalLink, Flame, Trophy } from "lucide-react";
import Link from "next/link";
import { type KeyboardEvent, useEffect, useId, useRef } from "react";

import { QuestionStage } from "@/components/quiz/QuestionStage";
import { CHOICE_KEYS, QuizChoices } from "@/components/quiz/QuizChoices";
import { QuizStatus } from "@/components/quiz/QuizStatus";
import { StickyBar } from "@/components/quiz/StickyBar";
import { TypeBadge } from "@/components/TypeBadge";
import { Button } from "@/components/ui/button";
import { useCountdown } from "@/hooks/useCountdown";
import type { QuizAnswer } from "@/hooks/useQuiz";
import { feedbackMessage, QUIZ_ROUNDS, QUIZ_SECONDS } from "@/lib/quiz";
import type { GameQuestion } from "@/lib/quizQuestions";
import { isEndless, livesLeft, type QuizRun, TIME_ATTACK_PENALTY } from "@/lib/quizRun";
import { cn } from "@/lib/utils";

interface QuizRoundProps {
    run: QuizRun;
    question: GameQuestion;
    index: number;
    result: QuizAnswer | null;
    timeLeft: number | null;
    ready: boolean;
    over: boolean;
    valueAt: (secondsLeft: number) => number;
    onAnswer: (pickedId: number | null, secondsLeft: number) => void;
    onNext: () => void;
    onStop: () => void;
}

/**
 * Writes a number of coins with the right plural.
 *
 * @param coins - Coins earned
 * @returns The signed count followed by its French noun
 */
function coinText(coins: number): string {
    return `+${coins} ${coins > 1 ? "pièces" : "pièce"}`;
}

/**
 * One question of the quiz: status of the mode, prompt, four large answers, feedback and next step.
 *
 * Keys 1 to 4 answer, only while focus is inside the quiz (WCAG 2.1.4). A held key does not repeat,
 * so it cannot press the next button or answer the next question. A new question moves focus to its
 * heading, scrolling it into view since the page keeps the scroll of the previous screen, and the
 * answer moves focus to the Next button in the sticky bar. The feedback lives in a polite status
 * region that keeps the room of its longest lines, and the types and the Pokedex link come under
 * the answers, so nothing moves the answers once one is picked. A question of a time attack never
 * times out, its timer only lowers what the answer pays.
 *
 * @param run - Current run
 * @param question - Question on screen
 * @param index - Zero based position of the question
 * @param result - How the visitor answered, null while the question is open
 * @param timeLeft - Seconds left in a time attack, null in the other modes
 * @param ready - False while the picture of the question loads, the clocks wait for it
 * @param over - True when the run accepts no more answers
 * @param valueAt - Coins a right answer earns with that many seconds left on the question
 * @param onAnswer - Called with the picked id, or null when the time ran out, and the seconds left
 * @param onNext - Goes to the next question, or to the result when the run is over
 * @param onStop - Ends the run early
 */
export function QuizRound({
    run,
    question,
    index,
    result,
    timeLeft,
    ready,
    over,
    valueAt,
    onAnswer,
    onNext,
    onStop,
}: QuizRoundProps) {
    const headingRef = useRef<HTMLHeadingElement>(null);
    const nextRef = useRef<HTMLButtonElement>(null);
    const feedbackRef = useRef<HTMLDivElement>(null);
    const id = useId();
    const revealed = result !== null;
    const left = useCountdown(QUIZ_SECONDS, run.timer && !revealed && ready, index, () => {
        if (run.mode !== "timeAttack") onAnswer(null, 0);
    });
    const { kind, subject, choices, answerId } = question;
    const label = choices.find((choice) => choice.id === answerId)?.label ?? "";
    const message = result ? feedbackMessage(result.outcome, label) : "";
    const failed = result !== null && result.outcome !== "correct";
    const penalty = failed && run.mode === "timeAttack" ? `-${TIME_ATTACK_PENALTY} s` : "";
    const extra = result && result.coins > 0 ? coinText(result.coins) : penalty;
    const lives = livesLeft(run);
    const livesNote =
        failed && run.mode === "survival" ? ` Vies restantes : ${lives}.` : ("" as const);
    const longest = [
        `${feedbackMessage(run.timer ? "timeout" : "wrong", label)} -0 s`,
        `${feedbackMessage("correct", label)} +0 pièces`,
    ];
    const pokemonId = kind === "evolution" ? answerId : subject.id;
    const pokemonName = kind === "evolution" ? label : subject.name;

    useEffect(() => {
        const heading = headingRef.current;
        const round = heading?.closest("section");

        heading?.focus({ preventScroll: true });

        if (!round) return;

        const box = round.getBoundingClientRect();

        if (box.top < 0 || box.bottom > window.innerHeight)
            round.scrollIntoView({ block: "start" });
    }, []);

    useEffect(() => {
        if (!revealed) return;

        nextRef.current?.focus({ preventScroll: true });

        const feedback = feedbackRef.current;

        if (feedback && feedback.getBoundingClientRect().top < 0) {
            feedback.scrollIntoView({ block: "start" });
        }
    }, [revealed]);

    const pick = (choiceId: number) => onAnswer(choiceId, left);

    const handleKeys = (event: KeyboardEvent<HTMLElement>) => {
        if (event.repeat) {
            if (event.key === "Enter" || event.key === " ") event.preventDefault();

            return;
        }

        if (event.ctrlKey || event.metaKey || event.altKey || revealed) return;

        const choice = choices[CHOICE_KEYS.indexOf(event.key)];

        if (choice) pick(choice.id);
    };

    return (
        <section
            aria-labelledby={`${id}-title`}
            onKeyDown={handleKeys}
            className="grid scroll-mt-3 gap-3"
        >
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <h2
                    id={`${id}-title`}
                    ref={headingRef}
                    tabIndex={-1}
                    aria-describedby={`${id}-prompt`}
                    className="text-lg font-bold outline-none"
                >
                    Question {index + 1}
                    {isEndless(run.mode) ? "" : ` sur ${QUIZ_ROUNDS}`}
                </h2>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                        <Trophy aria-hidden="true" className="size-4 text-primary-text" />
                        Score : {run.progress.correct}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <Flame aria-hidden="true" className="size-4 text-primary-text" />
                        Série : {run.progress.streak}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <Coins aria-hidden="true" className="size-4 text-warning" />
                        Gains : {run.reward.total}
                    </span>
                </p>
            </div>
            <QuizStatus
                run={run}
                timeLeft={timeLeft}
                questionLeft={left}
                value={valueAt(left)}
                revealed={revealed}
            />
            <p id={`${id}-prompt`} className="text-center text-lg leading-snug font-bold">
                {question.prompt}
            </p>
            <QuestionStage question={question} revealed={revealed} />
            <div
                ref={feedbackRef}
                className="grid min-h-8 items-center justify-items-center text-center"
            >
                {longest.map((line) => (
                    <p
                        key={line}
                        aria-hidden="true"
                        className="invisible col-start-1 row-start-1 flex items-center gap-2 text-lg font-bold"
                    >
                        <span className="size-6 shrink-0" />
                        <span>{line}</span>
                    </p>
                ))}
                <p
                    role="status"
                    aria-live="polite"
                    className={cn(
                        "col-start-1 row-start-1 flex items-center gap-2 text-lg font-bold",
                        result?.outcome === "correct" ? "text-success" : "text-destructive-text",
                    )}
                >
                    {result ? (
                        result.outcome === "correct" ? (
                            <CircleCheck aria-hidden="true" className="pop size-6 shrink-0" />
                        ) : (
                            <CircleX aria-hidden="true" className="pop size-6 shrink-0" />
                        )
                    ) : null}
                    <span key={result?.outcome ?? "open"} className="enter">
                        {message}
                        {extra ? ` ${extra}` : ""}
                        <span className="sr-only">{livesNote}</span>
                    </span>
                </p>
            </div>
            <QuizChoices
                question={question}
                revealed={revealed}
                pickedId={result?.pickedId ?? null}
                labelledBy={`${id}-prompt`}
                onPick={pick}
            />
            {revealed ? (
                <div className="enter flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
                    {kind === "evolution" ? null : (
                        <ul aria-label={`Types de ${subject.name}`} className="flex gap-2">
                            {subject.types.map((type) => (
                                <li key={type}>
                                    <TypeBadge type={type} />
                                </li>
                            ))}
                        </ul>
                    )}
                    <Button asChild variant="ghost" size="sm" className="text-primary-text">
                        <Link href={`/pokemon/${pokemonId}/`} target="_blank" rel="noopener">
                            Voir {pokemonName}
                            <ExternalLink aria-hidden="true" />
                            <span className="sr-only">
                                dans le Pokédex (s’ouvre dans un nouvel onglet)
                            </span>
                        </Link>
                    </Button>
                </div>
            ) : null}
            {revealed ? (
                <StickyBar>
                    <Button ref={nextRef} size="lg" onClick={onNext}>
                        {over ? "Voir le résultat" : "Question suivante"}
                    </Button>
                </StickyBar>
            ) : (
                <p className="hidden text-center text-sm text-muted-foreground pointer-fine:block">
                    Astuce : les touches 1 à 4 répondent aussi.
                </p>
            )}
            {over ? null : (
                <Button variant="ghost" size="sm" onClick={onStop} className="justify-self-center">
                    Arrêter la partie
                </Button>
            )}
        </section>
    );
}
