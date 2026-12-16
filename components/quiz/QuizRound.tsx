"use client";

import { CircleCheck, CircleX, ExternalLink, Flame, Timer, Trophy } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, type KeyboardEvent, useEffect, useId, useRef } from "react";

import { Silhouette } from "@/components/quiz/Silhouette";
import { StickyBar } from "@/components/quiz/StickyBar";
import { TypeBadge } from "@/components/TypeBadge";
import { Button } from "@/components/ui/button";
import { useCountdown } from "@/hooks/useCountdown";
import type { QuizAnswer } from "@/hooks/useQuiz";
import { feedbackMessage, QUIZ_SECONDS, type QuizProgress, type QuizQuestion } from "@/lib/quiz";
import { cn } from "@/lib/utils";

interface QuizRoundProps {
    question: QuizQuestion;
    index: number;
    total: number;
    progress: QuizProgress;
    result: QuizAnswer | null;
    timer: boolean;
    onAnswer: (pickedId: number | null) => void;
    onNext: () => void;
}

// Keyboard shortcuts of the four answers, in display order
const KEYS = ["1", "2", "3", "4"];

/**
 * One question of the quiz: silhouette, four large answers, immediate feedback and the next step.
 *
 * Answers are full width buttons of 56 px or more with keys 1 to 4 as a shortcut, active only while
 * focus is inside the quiz (WCAG 2.1.4). A new question moves focus to its heading so keyboard and
 * screen reader users start in the right place, and the answer moves focus to the Next button in
 * the sticky bar. The feedback lives in a polite status region that is always in the page. The
 * optional timer shows its seconds as text and announces only the last five seconds.
 *
 * @param question - Answer and the four options in display order
 * @param index - Zero based position of the question
 * @param total - Number of questions in the session
 * @param progress - Score and streak so far, including this question once answered
 * @param result - How the visitor answered, null while the question is open
 * @param timer - Whether the optional timer is on
 * @param onAnswer - Called with the picked Pokemon id, or null when the time ran out
 * @param onNext - Goes to the next question, or to the result after the last one
 */
export function QuizRound({
    question,
    index,
    total,
    progress,
    result,
    timer,
    onAnswer,
    onNext,
}: QuizRoundProps) {
    const headingRef = useRef<HTMLHeadingElement>(null);
    const nextRef = useRef<HTMLButtonElement>(null);
    const feedbackRef = useRef<HTMLDivElement>(null);
    const promptId = useId();
    const left = useCountdown(QUIZ_SECONDS, timer && result === null, index, () => onAnswer(null));
    const { answer, options } = question;
    const isLast = index + 1 === total;
    const revealed = result !== null;
    const message = result ? feedbackMessage(result.outcome, answer.name) : "";
    const streakNote =
        result?.outcome === "correct" && progress.streak >= 2
            ? ` Série de ${progress.streak}.`
            : "";

    useEffect(() => {
        headingRef.current?.focus({ preventScroll: true });
    }, [index]);

    useEffect(() => {
        if (!revealed) return;

        nextRef.current?.focus({ preventScroll: true });
        feedbackRef.current?.scrollIntoView({ block: "nearest" });
    }, [revealed]);

    const handleKeys = (event: KeyboardEvent<HTMLElement>) => {
        if (event.ctrlKey || event.metaKey || event.altKey || revealed) return;

        const option = options[KEYS.indexOf(event.key)];

        if (option) onAnswer(option.id);
    };

    return (
        <section
            aria-labelledby={`${promptId}-title`}
            onKeyDown={handleKeys}
            className="grid gap-3"
        >
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <h2
                    id={`${promptId}-title`}
                    ref={headingRef}
                    tabIndex={-1}
                    className="text-lg font-bold outline-none"
                >
                    Question {index + 1} sur {total}
                </h2>
                <p className="flex items-center gap-4 text-sm font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                        <Trophy aria-hidden="true" className="size-4 text-primary-text" />
                        Score : {progress.correct}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <Flame aria-hidden="true" className="size-4 text-primary-text" />
                        Série : {progress.streak}
                    </span>
                </p>
            </div>
            {timer ? (
                <div className="grid gap-1.5">
                    <p
                        role="timer"
                        className={cn(
                            "flex items-center gap-1.5 text-sm font-semibold tabular-nums",
                            left <= 5 && !revealed
                                ? "text-destructive-text"
                                : "text-muted-foreground",
                        )}
                    >
                        <Timer aria-hidden="true" className="size-4" />
                        Temps restant : {left} s
                    </p>
                    <span
                        aria-hidden="true"
                        className="h-2 overflow-hidden rounded-full bg-secondary ring-1 ring-border ring-inset"
                    >
                        <span
                            style={{ "--left": `${(left / QUIZ_SECONDS) * 100}%` } as CSSProperties}
                            className="block h-full w-(--left) rounded-full bg-primary-text motion-safe:transition-[width] motion-safe:duration-1000 motion-safe:ease-linear"
                        />
                    </span>
                    <p role="status" className="sr-only">
                        {timer && !revealed && left === 5 ? "Plus que 5 secondes." : ""}
                    </p>
                </div>
            ) : null}
            <Silhouette
                id={answer.id}
                name={answer.name}
                revealed={revealed}
                className="h-[min(22dvh,11rem)] sm:h-[min(30dvh,15rem)]"
            />
            <div
                ref={feedbackRef}
                className="flex min-h-8 scroll-mb-32 flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center"
            >
                <p
                    role="status"
                    aria-live="polite"
                    className={cn(
                        "flex items-center gap-2 text-lg font-bold",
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
                        {streakNote}
                    </span>
                </p>
                {revealed ? (
                    <>
                        <ul aria-label="Types" className="flex gap-2">
                            {answer.types.map((type) => (
                                <li key={type}>
                                    <TypeBadge type={type} />
                                </li>
                            ))}
                        </ul>
                        <Button asChild variant="ghost" size="sm" className="text-primary-text">
                            <Link href={`/pokemon/${answer.id}/`} target="_blank" rel="noopener">
                                Voir dans le Pokédex
                                <ExternalLink aria-hidden="true" />
                                <span className="sr-only">(s’ouvre dans un nouvel onglet)</span>
                            </Link>
                        </Button>
                    </>
                ) : null}
            </div>
            <div
                role="group"
                aria-label="Qui est ce Pokémon ?"
                className="enter-list grid gap-2 sm:grid-cols-2"
            >
                {options.map((option, position) => {
                    const isAnswer = option.id === answer.id;
                    const isPicked = result?.pickedId === option.id;

                    return (
                        <button
                            key={option.id}
                            type="button"
                            disabled={revealed}
                            aria-keyshortcuts={KEYS[position]}
                            onClick={() => onAnswer(option.id)}
                            className={cn(
                                "flex min-h-13 w-full items-center gap-3 rounded-2xl border-2 bg-card px-4 py-1.5 text-left text-base font-semibold text-card-foreground shadow-key transition-[background-color,border-color,translate] enabled:key enabled:hover:border-primary-text enabled:hover:bg-secondary enabled:active:bg-secondary-press",
                                revealed && isAnswer && "pop border-success bg-success/10",
                                revealed &&
                                    isPicked &&
                                    !isAnswer &&
                                    "shake border-destructive-text bg-destructive/10",
                                revealed && !isAnswer && !isPicked && "text-muted-foreground",
                            )}
                        >
                            <span
                                aria-hidden="true"
                                className="hidden size-7 shrink-0 place-items-center rounded-md border-2 text-sm font-bold pointer-fine:grid"
                            >
                                {KEYS[position]}
                            </span>
                            <span className="min-w-0 flex-1">{option.name}</span>
                            {revealed && isAnswer ? (
                                <>
                                    <CircleCheck
                                        aria-hidden="true"
                                        className="size-6 shrink-0 text-success"
                                    />
                                    <span className="sr-only">Bonne réponse</span>
                                </>
                            ) : null}
                            {revealed && isPicked && !isAnswer ? (
                                <>
                                    <CircleX
                                        aria-hidden="true"
                                        className="size-6 shrink-0 text-destructive-text"
                                    />
                                    <span className="sr-only">Votre réponse</span>
                                </>
                            ) : null}
                        </button>
                    );
                })}
            </div>
            {revealed ? (
                <StickyBar>
                    <Button ref={nextRef} size="lg" onClick={onNext}>
                        {isLast ? "Voir le résultat" : "Question suivante"}
                    </Button>
                </StickyBar>
            ) : (
                <p className="hidden text-center text-sm text-muted-foreground pointer-fine:block">
                    Astuce : les touches 1 à 4 répondent aussi.
                </p>
            )}
        </section>
    );
}
