"use client";

import { Check, Play } from "lucide-react";
import { Checkbox } from "radix-ui";
import { useId } from "react";

import { RadioCards } from "@/components/quiz/RadioCards";
import { StickyBar } from "@/components/quiz/StickyBar";
import { Button } from "@/components/ui/button";
import { currentDay, useAccount } from "@/hooks/useAccount";
import { useQuizPrefs } from "@/hooks/useQuizPrefs";
import {
    bestFor,
    getDifficulty,
    PERFECT_BONUS,
    QUIZ_DIFFICULTIES,
    QUIZ_MODES,
    QUIZ_ROUNDS,
    QUIZ_SECONDS,
    type QuizDifficultyId,
    type QuizModeId,
} from "@/lib/quiz";
import { DAILY_DIFFICULTY } from "@/lib/quizQuestions";
import {
    canPlayRewardedDaily,
    ENDLESS_DAILY_COINS,
    endlessCoinsLeft,
    isEndless,
    QUIZ_LIVES,
    type QuizRunOptions,
    TIME_ATTACK_PENALTY,
    TIME_ATTACK_SECONDS,
} from "@/lib/quizRun";

interface QuizSetupProps {
    onStart: (options: QuizRunOptions) => void;
}

// Rules of each mode, coins included
const RULES: Record<QuizModeId, string> = {
    classic: `${QUIZ_ROUNDS} questions mêlées : silhouettes, types, évolutions, descriptions et comparaisons. Une pièce par bonne réponse, ${PERFECT_BONUS} de plus pour un sans-faute.`,
    survival: `La partie s’arrête à la ${QUIZ_LIVES}e erreur. Une pièce par bonne réponse.`,
    timeAttack: `${TIME_ATTACK_SECONDS} secondes pour répondre au plus de questions. Une erreur retire ${TIME_ATTACK_PENALTY} secondes, et le chrono s’arrête entre deux questions. Une réponse rapide rapporte jusqu’à 3 pièces.`,
    daily: `${QUIZ_ROUNDS} questions, les mêmes pour tous aujourd’hui. Seule la première tentative du jour rapporte, même interrompue : une pièce par bonne réponse, ${PERFECT_BONUS} de plus pour un sans-faute.`,
};

/**
 * Start screen of the quiz: mode, difficulty, optional timer, coin rules and the start button.
 *
 * The timer is off by default and optional (WCAG 2.2.1), except in the time attack whose point it
 * is. The daily challenge has a fixed difficulty. Choices are remembered between visits, and the
 * record of the chosen mode is shown next to each difficulty once there is one.
 *
 * @param onStart - Called with the chosen mode, difficulty and timer flag
 */
export function QuizSetup({ onStart }: QuizSetupProps) {
    const { prefs, ready, setMode, setDifficulty, setTimer } = useQuizPrefs();
    const id = useId();
    const { mode } = prefs;
    const { server, resolving } = useAccount();
    const daily = mode === "daily";
    const timeAttack = mode === "timeAttack";
    const today = server?.day ?? currentDay();
    const rewarded = !ready || canPlayRewardedDaily(prefs, today);
    const capped = isEndless(mode) || (mode === "classic" && prefs.timer);

    const record = (difficulty: QuizDifficultyId) => {
        const best = ready ? bestFor(prefs, mode, difficulty) : 0;

        if (best === 0) return undefined;

        return isEndless(mode) ? `Record ${best}` : `Record ${best}/${QUIZ_ROUNDS}`;
    };

    return (
        <section aria-labelledby={`${id}-title`} className="grid gap-5">
            <h2 id={`${id}-title`} className="text-xl font-bold">
                Nouvelle partie
            </h2>
            <RadioCards
                legend="Mode de jeu"
                layout="grid"
                value={mode}
                onChange={setMode}
                options={QUIZ_MODES.map((item) => ({
                    value: item.id,
                    label: item.label,
                    description: item.description,
                    detail:
                        item.id === "daily" && ready
                            ? rewarded
                                ? "À jouer"
                                : "Déjà joué"
                            : undefined,
                }))}
            />
            <p className="text-muted-foreground">{RULES[mode]}</p>
            {daily ? (
                <p className="rounded-2xl border bg-card px-3.5 py-3 text-sm font-semibold">
                    Toujours sur les {getDifficulty(DAILY_DIFFICULTY).label.toLowerCase()}.
                    {record(DAILY_DIFFICULTY) ? ` ${record(DAILY_DIFFICULTY)}.` : ""}
                </p>
            ) : (
                <RadioCards
                    legend="Difficulté"
                    value={prefs.difficulty}
                    onChange={setDifficulty}
                    options={QUIZ_DIFFICULTIES.map((difficulty) => ({
                        value: difficulty.id,
                        label: difficulty.label,
                        description: difficulty.description,
                        detail: record(difficulty.id),
                    }))}
                />
            )}
            {timeAttack ? null : (
                <label
                    htmlFor={id}
                    className="press flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border-2 bg-card px-3.5 py-3 transition-[background-color,border-color,translate,scale] hover:border-primary-text/60 hover:bg-secondary active:bg-secondary-press has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring has-data-[state=checked]:border-primary-text max-[18rem]:flex-col max-[18rem]:px-2"
                >
                    <Checkbox.Root
                        id={id}
                        checked={prefs.timer}
                        onCheckedChange={(checked) => setTimer(checked === true)}
                        aria-labelledby={`${id}-label`}
                        aria-describedby={`${id}-hint`}
                        className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border-2 border-input bg-card transition-[background-color,border-color] focus-visible:outline-none data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                    >
                        <Checkbox.Indicator>
                            <Check aria-hidden="true" className="pop size-4" strokeWidth={3} />
                        </Checkbox.Indicator>
                    </Checkbox.Root>
                    <span className="min-w-0">
                        <span id={`${id}-label`} className="block leading-tight font-semibold">
                            Chronomètre de {QUIZ_SECONDS} secondes par question
                        </span>
                        <span
                            id={`${id}-hint`}
                            className="mt-0.5 block text-sm leading-snug text-muted-foreground"
                        >
                            Facultatif. Une bonne réponse vaut alors ×3 avec 10 s ou plus restantes,
                            ×2 avec 5 s ou plus, sinon ×1.
                        </span>
                    </span>
                </label>
            )}
            {capped && ready ? (
                <p className="text-sm text-muted-foreground">
                    {mode === "classic" ? "Les pièces en plus du chronomètre" : "Ces pièces"}{" "}
                    comptent dans un plafond de {ENDLESS_DAILY_COINS} par jour, partagé entre la
                    survie, le contre-la-montre et le bonus de vitesse. Reste aujourd’hui :{" "}
                    <span className="font-semibold">{endlessCoinsLeft(prefs, today)}</span>.
                </p>
            ) : null}
            <StickyBar>
                <Button
                    size="lg"
                    className="w-full"
                    disabled={resolving}
                    onClick={() =>
                        onStart({ mode, difficulty: prefs.difficulty, timer: prefs.timer })
                    }
                >
                    <Play aria-hidden="true" />
                    {daily && !rewarded ? "Rejouer sans récompense" : "Commencer la partie"}
                </Button>
            </StickyBar>
        </section>
    );
}
