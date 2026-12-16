"use client";

import { Check, Play } from "lucide-react";
import { Checkbox } from "radix-ui";
import { useId } from "react";

import { RadioCards } from "@/components/quiz/RadioCards";
import { StickyBar } from "@/components/quiz/StickyBar";
import { Button } from "@/components/ui/button";
import { currentDay, useAccount } from "@/hooks/useAccount";
import { useI18n } from "@/hooks/useI18n";
import { useQuizPrefs } from "@/hooks/useQuizPrefs";
import {
    bestFor,
    PERFECT_BONUS,
    QUIZ_DIFFICULTIES,
    QUIZ_MODES,
    QUIZ_ROUNDS,
    QUIZ_SECONDS,
    type QuizDifficultyId,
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

// Figures written in the rules of the modes
const RULE_VALUES = {
    rounds: QUIZ_ROUNDS,
    bonus: PERFECT_BONUS,
    lives: QUIZ_LIVES,
    seconds: TIME_ATTACK_SECONDS,
    penalty: TIME_ATTACK_PENALTY,
};

/**
 * Start screen of the quiz: mode, difficulty, optional timer, coin rules and the start button.
 *
 * The timer is off by default and optional (WCAG 2.2.1), except in the time attack whose point it
 * is. The daily challenge has a fixed difficulty. Choices are remembered between visits, and the
 * record of the chosen mode is shown next to each difficulty once there is one. From 1024 px the
 * modes sit on the left, the settings and the start button on the right.
 *
 * @param onStart - Called with the chosen mode, difficulty and timer flag
 */
export function QuizSetup({ onStart }: QuizSetupProps) {
    const { prefs, ready, setMode, setDifficulty, setTimer } = useQuizPrefs();
    const id = useId();
    const i18n = useI18n();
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

        const score = isEndless(mode) ? best : `${best}/${QUIZ_ROUNDS}`;

        return i18n.t("quiz.record", { score });
    };

    return (
        <section
            aria-labelledby={`${id}-title`}
            className="grid gap-5 lg:grid-cols-2 lg:items-start lg:gap-x-8"
        >
            <h2 id={`${id}-title`} className="text-xl font-bold lg:col-span-2">
                {i18n.t("quiz.new")}
            </h2>
            <div className="contents lg:grid lg:content-start lg:gap-5">
                <RadioCards
                    legend={i18n.t("quiz.mode")}
                    layout="grid"
                    className="lg:max-xl:[&_[role=radiogroup]]:grid-cols-1"
                    value={mode}
                    onChange={setMode}
                    options={QUIZ_MODES.map((item) => ({
                        value: item.id,
                        label: i18n.t(`quiz.modes.${item.id}.label`),
                        description: i18n.t(`quiz.modes.${item.id}.description`),
                        detail:
                            item.id === "daily" && ready
                                ? i18n.t(rewarded ? "quiz.toPlay" : "quiz.played")
                                : undefined,
                    }))}
                />
                <p className="text-muted-foreground">{i18n.t(`quiz.rules.${mode}`, RULE_VALUES)}</p>
            </div>
            <div className="contents lg:grid lg:content-start lg:gap-5">
                {daily ? (
                    <p className="rounded-2xl border bg-card px-3.5 py-3 text-sm font-semibold">
                        {i18n.t("quiz.alwaysOn", {
                            difficulty: i18n.t(`quiz.difficultyNames.${DAILY_DIFFICULTY}`),
                        })}
                        {record(DAILY_DIFFICULTY) ? ` ${record(DAILY_DIFFICULTY)}.` : ""}
                    </p>
                ) : (
                    <RadioCards
                        legend={i18n.t("quiz.difficulty")}
                        value={prefs.difficulty}
                        onChange={setDifficulty}
                        options={QUIZ_DIFFICULTIES.map((difficulty) => ({
                            value: difficulty.id,
                            label: i18n.t(`quiz.difficulties.${difficulty.id}.label`),
                            description: i18n.t(`quiz.difficulties.${difficulty.id}.description`),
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
                                {i18n.t("quiz.timer", { seconds: QUIZ_SECONDS })}
                            </span>
                            <span
                                id={`${id}-hint`}
                                className="mt-0.5 block text-sm leading-snug text-muted-foreground"
                            >
                                {i18n.t("quiz.timerHint")}
                            </span>
                        </span>
                    </label>
                )}
                {capped && ready ? (
                    <p className="text-sm text-muted-foreground">
                        {i18n.rich(mode === "classic" ? "quiz.capSpeed" : "quiz.capCoins", {
                            cap: ENDLESS_DAILY_COINS,
                            left: (
                                <span className="font-semibold">
                                    {endlessCoinsLeft(prefs, today)}
                                </span>
                            ),
                        })}
                    </p>
                ) : null}
                <StickyBar>
                    <Button
                        size="lg"
                        className="w-full lg:w-auto lg:min-w-72 lg:justify-self-start"
                        disabled={resolving}
                        onClick={() =>
                            onStart({ mode, difficulty: prefs.difficulty, timer: prefs.timer })
                        }
                    >
                        <Play aria-hidden="true" />
                        {i18n.t(daily && !rewarded ? "quiz.replayFree" : "quiz.start")}
                    </Button>
                </StickyBar>
            </div>
        </section>
    );
}
