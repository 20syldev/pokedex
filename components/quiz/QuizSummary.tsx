"use client";

import {
    CircleCheck,
    CircleX,
    Coins,
    Flame,
    PackageOpen,
    RotateCcw,
    Settings2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";

import { PokemonImage } from "@/components/PokemonImage";
import { Button } from "@/components/ui/button";
import type { QuizAnswer } from "@/hooks/useQuiz";
import { formatNumber } from "@/lib/format";
import {
    getDifficulty,
    PERFECT_BONUS,
    type QuizDifficultyId,
    type QuizProgress,
    type QuizQuestion,
    type QuizReward,
    scoreMessage,
} from "@/lib/quiz";

interface QuizSummaryProps {
    difficulty: QuizDifficultyId;
    questions: readonly QuizQuestion[];
    answers: readonly QuizAnswer[];
    progress: QuizProgress;
    reward: QuizReward;
    best: number;
    onRestart: () => void;
    onChangeDifficulty: () => void;
}

/**
 * End screen of a session: score, coins earned, best streak, a recap of every Pokemon and next steps.
 *
 * Focus moves to the heading when the screen appears, and the heading carries the score so a
 * screen reader announces the result at once. The coins were already credited answer by answer,
 * this only reports them. Each recap line states success or failure in words next to its icon and
 * links to the Pokedex page. The next steps come right under the score, before the long recap, so
 * they are reachable without scrolling and nothing sticky hides the list.
 *
 * @param difficulty - Difficulty that was played
 * @param questions - The questions of the session, in order
 * @param answers - How each question was answered, in order
 * @param progress - Final score and streaks
 * @param reward - Coins earned, with the perfect bonus shown separately
 * @param best - Personal best of this difficulty, already updated with this session
 * @param onRestart - Starts a new session with the same settings
 * @param onChangeDifficulty - Goes back to the start screen
 */
export function QuizSummary({
    difficulty,
    questions,
    answers,
    progress,
    reward,
    best,
    onRestart,
    onChangeDifficulty,
}: QuizSummaryProps) {
    const headingRef = useRef<HTMLHeadingElement>(null);
    const titleId = useId();
    const total = questions.length;

    useEffect(() => {
        headingRef.current?.focus();
    }, []);

    return (
        <section aria-labelledby={titleId} className="grid gap-5">
            <div className="grid justify-items-center gap-2 rounded-3xl border bg-card p-5 text-center shadow-card">
                <h2
                    id={titleId}
                    ref={headingRef}
                    tabIndex={-1}
                    className="text-xl font-bold outline-none"
                >
                    Partie terminée : {progress.correct} sur {total}
                </h2>
                <p aria-hidden="true" className="pop text-5xl font-extrabold tabular-nums">
                    {progress.correct}
                    <span className="text-2xl text-muted-foreground"> / {total}</span>
                </p>
                <p className="text-muted-foreground">{scoreMessage(progress.correct, total)}</p>
                <p className="text-sm text-muted-foreground">
                    Difficulté : {getDifficulty(difficulty).label}
                </p>
            </div>
            <dl className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-3">
                <div className="grid gap-1 rounded-2xl border bg-card p-3 max-[379px]:flex max-[379px]:flex-wrap max-[379px]:items-center max-[379px]:justify-between">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Coins aria-hidden="true" className="size-5 shrink-0 text-warning" />
                        Pièces gagnées
                    </dt>
                    <dd className="font-bold">
                        +{reward.total}
                        {reward.bonus > 0 ? (
                            <span className="block text-sm font-semibold text-success">
                                dont {PERFECT_BONUS} de bonus sans-faute
                            </span>
                        ) : null}
                    </dd>
                </div>
                <div className="grid gap-1 rounded-2xl border bg-card p-3 max-[379px]:flex max-[379px]:flex-wrap max-[379px]:items-center max-[379px]:justify-between">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Flame aria-hidden="true" className="size-5 shrink-0 text-primary-text" />
                        Meilleure série
                    </dt>
                    <dd className="font-bold">{progress.bestStreak}</dd>
                </div>
                <div className="grid gap-1 rounded-2xl border bg-card p-3 max-[379px]:flex max-[379px]:flex-wrap max-[379px]:items-center max-[379px]:justify-between">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
                        Record
                    </dt>
                    <dd className="font-bold">
                        {best} / {total}
                    </dd>
                </div>
            </dl>
            <div className="grid gap-2 sm:grid-cols-2">
                <Button size="lg" onClick={onRestart} className="sm:col-span-2">
                    <RotateCcw aria-hidden="true" />
                    Rejouer
                </Button>
                <Button variant="outline" onClick={onChangeDifficulty}>
                    <Settings2 aria-hidden="true" />
                    Changer de difficulté
                </Button>
                <Button asChild variant="outline">
                    <Link href="/boosters/">
                        <PackageOpen aria-hidden="true" />
                        Dépenser mes pièces en boosters
                    </Link>
                </Button>
            </div>
            <div className="grid gap-2">
                <h3 className="text-base font-bold">Les Pokémon de la partie</h3>
                <p className="text-sm text-muted-foreground">
                    Ils sont tous marqués comme vus dans votre collection.
                </p>
                <ol className="enter-list grid gap-2 sm:grid-cols-2">
                    {questions.map((question, position) => {
                        const answer = answers[position];
                        const correct = answer?.outcome === "correct";

                        return (
                            <li key={question.answer.id}>
                                <Link
                                    href={`/pokemon/${question.answer.id}/`}
                                    className="press group flex min-h-14 items-center gap-3 rounded-2xl border bg-card px-3 py-1.5 hover:border-primary-text hover:bg-secondary active:bg-secondary-press"
                                >
                                    <PokemonImage
                                        id={question.answer.id}
                                        name={question.answer.name}
                                        variant="sprite"
                                        decorative
                                        className="size-12 transition-[scale] group-hover:zoom-art group-focus-visible:zoom-art"
                                    />
                                    <span className="min-w-0 flex-1">
                                        <span className="block leading-tight font-semibold">
                                            {question.answer.name}
                                        </span>
                                        <span className="block text-sm text-muted-foreground">
                                            {formatNumber(question.answer.id)}
                                        </span>
                                    </span>
                                    <span
                                        className={
                                            correct
                                                ? "inline-flex items-center gap-1 text-sm font-semibold text-success"
                                                : "inline-flex items-center gap-1 text-sm font-semibold text-destructive-text"
                                        }
                                    >
                                        {correct ? (
                                            <CircleCheck aria-hidden="true" className="size-5" />
                                        ) : (
                                            <CircleX aria-hidden="true" className="size-5" />
                                        )}
                                        {correct ? "Réussi" : "Raté"}
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </section>
    );
}
