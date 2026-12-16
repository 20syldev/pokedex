"use client";

import { Play } from "lucide-react";
import { useId } from "react";

import { RadioCards } from "@/components/quiz/RadioCards";
import { StickyBar } from "@/components/quiz/StickyBar";
import { Button } from "@/components/ui/button";
import { useQuizPrefs } from "@/hooks/useQuizPrefs";
import {
    PERFECT_BONUS,
    QUIZ_DIFFICULTIES,
    QUIZ_ROUNDS,
    QUIZ_SECONDS,
    type QuizDifficultyId,
} from "@/lib/quiz";

interface QuizSetupProps {
    onStart: (difficulty: QuizDifficultyId, timer: boolean) => void;
}

/**
 * Start screen of the quiz: difficulty, optional timer and the start button pinned in the thumb zone.
 *
 * The timer is off by default and always optional (WCAG 2.2.1). Choices are remembered between
 * visits, and the personal best of each difficulty is shown next to it once there is one.
 *
 * @param onStart - Called with the chosen difficulty and timer flag when the visitor starts
 */
export function QuizSetup({ onStart }: QuizSetupProps) {
    const prefs = useQuizPrefs();
    const timerId = useId();

    return (
        <section aria-labelledby={`${timerId}-title`} className="grid gap-5">
            <div className="grid gap-1">
                <h2 id={`${timerId}-title`} className="text-xl font-bold">
                    Nouvelle partie
                </h2>
                <p className="text-muted-foreground">
                    {QUIZ_ROUNDS} silhouettes à reconnaître. Une pièce par bonne réponse,{" "}
                    {PERFECT_BONUS} de plus pour un sans-faute.
                </p>
            </div>
            <RadioCards
                legend="Difficulté"
                name="quiz-difficulty"
                value={prefs.difficulty}
                onChange={prefs.setDifficulty}
                options={QUIZ_DIFFICULTIES.map((difficulty) => ({
                    value: difficulty.id,
                    label: difficulty.label,
                    description: difficulty.description,
                    detail:
                        prefs.ready && prefs.best[difficulty.id] > 0
                            ? `Record ${prefs.best[difficulty.id]}/${QUIZ_ROUNDS}`
                            : undefined,
                }))}
            />
            <label
                htmlFor={timerId}
                className="press flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border-2 bg-card px-3.5 py-3 transition-[background-color,border-color,translate,scale] has-checked:border-primary-text has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring hover:border-primary-text/60 hover:bg-secondary active:bg-secondary-press"
            >
                <input
                    id={timerId}
                    type="checkbox"
                    checked={prefs.timer}
                    onChange={(event) => prefs.setTimer(event.target.checked)}
                    className="mt-0.5 size-6 shrink-0 accent-primary"
                />
                <span className="min-w-0">
                    <span className="block leading-tight font-semibold">
                        Chronomètre de {QUIZ_SECONDS} secondes par question
                    </span>
                    <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">
                        Facultatif et désactivé par défaut. Sans lui, vous prenez tout votre temps.
                    </span>
                </span>
            </label>
            <StickyBar>
                <Button
                    size="lg"
                    className="w-full"
                    onClick={() => onStart(prefs.difficulty, prefs.timer)}
                >
                    <Play aria-hidden="true" />
                    Commencer la partie
                </Button>
            </StickyBar>
        </section>
    );
}
