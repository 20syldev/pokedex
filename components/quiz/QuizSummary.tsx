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
import { useI18n } from "@/hooks/useI18n";
import type { QuizAnswer } from "@/hooks/useQuiz";
import { formatNumber } from "@/lib/format";
import { QUIZ_ROUNDS, scoreMessage } from "@/lib/quiz";
import type { GameQuestion } from "@/lib/quizQuestions";
import { isEndless, type QuizRun } from "@/lib/quizRun";

interface QuizSummaryProps {
    run: QuizRun;
    questions: readonly GameQuestion[];
    answers: readonly QuizAnswer[];
    previousBest: number;
    best: number;
    timeUp: boolean;
    onRestart: () => void;
    onChangeMode: () => void;
}

// Figure of the summary: label above its value, side by side on the narrowest screens
const FIGURE =
    "grid content-start gap-1 rounded-2xl border bg-card p-3 max-[23.75rem]:flex max-[23.75rem]:flex-wrap max-[23.75rem]:items-center max-[23.75rem]:justify-between";

/**
 * End screen of a run: score, coins earned, best streak, record, next steps and a recap.
 *
 * Focus moves to the heading when the screen appears, and the heading carries the score so a
 * screen reader announces the result at once. The coins were already credited answer by answer,
 * this only reports them. The next steps come before the long recap, whose lines say success or
 * failure in words next to their icon and link to the Pokedex page. From 1280 px the recap has a
 * column of its own beside the result.
 *
 * @param run - The finished run
 * @param questions - The questions answered, in order
 * @param answers - How each one was answered
 * @param previousBest - Record of this mode and difficulty before the run
 * @param best - Record now
 * @param timeUp - True when the clock of a time attack ended the run
 * @param onRestart - Starts a new run with the same settings
 * @param onChangeMode - Goes back to the start screen
 */
export function QuizSummary({
    run,
    questions,
    answers,
    previousBest,
    best,
    timeUp,
    onRestart,
    onChangeMode,
}: QuizSummaryProps) {
    const i18n = useI18n();
    const headingRef = useRef<HTMLHeadingElement>(null);
    const titleId = useId();
    const { mode, progress, reward } = run;
    const endless = isEndless(mode);
    const total = endless ? progress.answered : QUIZ_ROUNDS;
    const score = endless
        ? i18n.t("quiz.goodAnswers", { count: progress.correct })
        : i18n.t("quiz.scoreOf", { score: progress.correct, total });
    const title = i18n.t(timeUp ? "quiz.timeUp" : "quiz.over");
    const record = run.rewarded && best > previousBest;

    useEffect(() => {
        headingRef.current?.focus();
    }, []);

    return (
        <section
            aria-labelledby={titleId}
            className="grid gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:items-start xl:gap-x-8"
        >
            <div className="contents xl:grid xl:content-start xl:gap-5">
                <div className="grid justify-items-center gap-2 rounded-3xl border bg-card p-5 text-center shadow-card">
                    <h2
                        id={titleId}
                        ref={headingRef}
                        tabIndex={-1}
                        className="text-xl font-bold outline-none"
                    >
                        {i18n.t("quiz.summaryTitle", { title, score })}
                    </h2>
                    <p aria-hidden="true" className="pop text-5xl font-extrabold tabular-nums">
                        {progress.correct}
                        {endless ? null : (
                            <span className="text-2xl text-muted-foreground"> / {total}</span>
                        )}
                    </p>
                    <p className="text-muted-foreground">
                        {scoreMessage(progress.correct, total, i18n)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                        {i18n.t(`quiz.modes.${mode}.label`)},{" "}
                        {i18n.t(`quiz.difficulties.${run.difficulty}.label`)}
                    </p>
                </div>
                <dl className="grid grid-cols-1 gap-3 min-[23.75rem]:grid-cols-3">
                    <div className={FIGURE}>
                        <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Coins aria-hidden="true" className="size-5 shrink-0 text-warning" />
                            {i18n.t("quiz.earned")}
                        </dt>
                        <dd className="font-bold">
                            +{reward.total}
                            {reward.bonus > 0 ? (
                                <span className="block text-sm font-semibold text-success">
                                    {i18n.t("quiz.perfectBonus", { bonus: reward.bonus })}
                                </span>
                            ) : null}
                        </dd>
                    </div>
                    <div className={FIGURE}>
                        <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Flame
                                aria-hidden="true"
                                className="size-5 shrink-0 text-primary-text"
                            />
                            {i18n.t("quiz.bestStreak")}
                        </dt>
                        <dd className="font-bold">{progress.bestStreak}</dd>
                    </div>
                    <div className={FIGURE}>
                        <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CircleCheck
                                aria-hidden="true"
                                className="size-5 shrink-0 text-success"
                            />
                            {i18n.t("quiz.best")}
                        </dt>
                        <dd className="font-bold">
                            {best}
                            {endless ? "" : ` / ${total}`}
                            {record ? (
                                <span className="block text-sm font-semibold text-success">
                                    {i18n.t("quiz.newBest")}
                                </span>
                            ) : null}
                        </dd>
                    </div>
                </dl>
                {!run.rewarded ? (
                    <p className="text-center text-sm text-muted-foreground">
                        {i18n.t("quiz.practiceSummary")}
                    </p>
                ) : run.capped ? (
                    <p className="text-center text-sm text-muted-foreground">
                        {i18n.t("quiz.cappedSummary")}
                    </p>
                ) : null}
                <div className="grid gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap">
                    <Button size="lg" onClick={onRestart} className="sm:col-span-2">
                        <RotateCcw aria-hidden="true" />
                        {i18n.t(mode === "daily" ? "quiz.replayFree" : "quiz.replay")}
                    </Button>
                    <Button variant="outline" onClick={onChangeMode}>
                        <Settings2 aria-hidden="true" />
                        {i18n.t("quiz.changeMode")}
                    </Button>
                    <Button asChild variant="outline">
                        <Link href="/boosters/">
                            <PackageOpen aria-hidden="true" />
                            {i18n.t("quiz.spend")}
                        </Link>
                    </Button>
                </div>
            </div>
            {questions.length > 0 ? (
                <div className="grid gap-2">
                    <h3 className="text-base font-bold">{i18n.t("quiz.played10")}</h3>
                    <p className="text-sm text-muted-foreground">{i18n.t("quiz.allSeen")}</p>
                    <ol className="enter-list grid gap-2 sm:grid-cols-2">
                        {questions.map((question, position) => {
                            const correct = answers[position]?.outcome === "correct";
                            const { subject, kind } = question;

                            return (
                                <li key={position}>
                                    <Link
                                        href={`/pokemon/${subject.id}/`}
                                        className="press group flex min-h-14 flex-wrap items-center gap-x-3 rounded-2xl border bg-card px-3 py-1.5 hover:border-primary-text hover:bg-secondary active:bg-secondary-press max-[18rem]:justify-center max-[18rem]:px-1.5 max-[18rem]:text-center"
                                    >
                                        <PokemonImage
                                            id={subject.id}
                                            name={subject.name}
                                            variant="sprite"
                                            decorative
                                            className="size-12 transition-[scale] group-hover:zoom-art group-focus-visible:zoom-art"
                                        />
                                        <span className="flex-1 max-[18rem]:basis-full">
                                            <span className="block leading-tight font-semibold">
                                                {subject.name}
                                            </span>
                                            <span className="block text-sm text-muted-foreground">
                                                {formatNumber(subject.id)},{" "}
                                                {i18n.t(`quiz.kinds.${kind}`)}
                                            </span>
                                        </span>
                                        <span
                                            className={
                                                correct
                                                    ? "ml-auto inline-flex items-center gap-1 text-sm font-semibold text-success"
                                                    : "ml-auto inline-flex items-center gap-1 text-sm font-semibold text-destructive-text"
                                            }
                                        >
                                            {correct ? (
                                                <CircleCheck
                                                    aria-hidden="true"
                                                    className="size-5"
                                                />
                                            ) : (
                                                <CircleX aria-hidden="true" className="size-5" />
                                            )}
                                            {i18n.t(correct ? "quiz.success" : "quiz.failed")}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            ) : null}
        </section>
    );
}
