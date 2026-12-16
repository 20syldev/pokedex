import { Coins, Heart, Timer } from "lucide-react";
import type { CSSProperties } from "react";

import { QUIZ_SECONDS } from "@/lib/quiz";
import { livesLeft, QUIZ_LIVES, type QuizRun, TIME_ATTACK_SECONDS } from "@/lib/quizRun";
import { cn } from "@/lib/utils";

interface QuizStatusProps {
    run: QuizRun;
    timeLeft: number | null;
    questionLeft: number;
    value: number;
    revealed: boolean;
}

/**
 * What the mode puts under the score: lives, clock, coin multiplier and notes about the coins.
 *
 * The clock is the one of the run in a time attack and the one of the question otherwise, always
 * with its seconds as text. Only the last seconds are announced. The multiplier is what a right
 * answer pays right now, it goes down at 10 and 5 seconds and hides once answered. An untimed
 * classic run shows nothing.
 *
 * @param run - Current run
 * @param timeLeft - Seconds left in a time attack, null in the other modes
 * @param questionLeft - Seconds left on the question timer
 * @param value - Coins a right answer earns now
 * @param revealed - True once the question is answered
 * @returns The status block, or null when there is nothing to tell
 */
export function QuizStatus({ run, timeLeft, questionLeft, value, revealed }: QuizStatusProps) {
    const lives = run.mode === "survival" ? livesLeft(run) : null;
    const clock = timeLeft !== null ? Math.ceil(timeLeft) : run.timer ? questionLeft : null;
    const duration = timeLeft !== null ? TIME_ATTACK_SECONDS : QUIZ_SECONDS;
    const urgent = clock !== null && clock <= (timeLeft !== null ? 10 : 5) && !revealed;
    const warned = !revealed && (clock === 5 || (timeLeft !== null && clock === 10));
    const spent = value === 0 && run.rewarded;
    const multiplier = run.rewarded && run.timer && !spent;
    const row = lives !== null || clock !== null || multiplier;

    if (lives === null && clock === null && run.rewarded && !spent) return null;

    return (
        <div className="grid gap-1.5">
            {row ? (
                <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                    {lives !== null ? (
                        <p
                            role="img"
                            aria-label={`${lives} ${lives > 1 ? "vies" : "vie"} sur ${QUIZ_LIVES}`}
                            className="flex items-center gap-1 text-primary-text"
                        >
                            {Array.from({ length: QUIZ_LIVES }, (_, position) => (
                                <Heart
                                    key={position}
                                    aria-hidden="true"
                                    className={cn("size-6", position < lives && "fill-current")}
                                />
                            ))}
                        </p>
                    ) : null}
                    {clock !== null ? (
                        <p
                            role="timer"
                            className={cn(
                                "flex items-center gap-1.5 text-sm font-semibold tabular-nums",
                                urgent ? "text-destructive-text" : "text-muted-foreground",
                            )}
                        >
                            <Timer aria-hidden="true" className="size-4" />
                            Temps restant : {clock} s
                        </p>
                    ) : null}
                    {multiplier ? (
                        <p
                            className={cn(
                                "ml-auto flex items-center gap-1.5 text-sm font-bold tabular-nums",
                                revealed && "invisible",
                            )}
                        >
                            <Coins aria-hidden="true" className="size-4 text-warning" />
                            Pièces
                            <span key={value} className="pop inline-block text-lg">
                                ×{value}
                            </span>
                        </p>
                    ) : null}
                </div>
            ) : null}
            {clock !== null ? (
                <span
                    aria-hidden="true"
                    className="h-2 overflow-hidden rounded-full bg-secondary ring-1 ring-border ring-inset"
                >
                    <span
                        style={{ "--left": `${(clock / duration) * 100}%` } as CSSProperties}
                        className="block h-full w-(--left) rounded-full bg-primary-text motion-safe:transition-[width] motion-safe:duration-1000 motion-safe:ease-linear"
                    />
                </span>
            ) : null}
            {!run.rewarded ? (
                <p className="text-sm text-muted-foreground">
                    Entraînement : le défi d’aujourd’hui ne rapporte plus de pièces.
                </p>
            ) : null}
            {spent ? (
                <p className="text-sm text-muted-foreground">
                    Plafond du jour atteint : cette partie ne rapporte plus de pièces.
                </p>
            ) : null}
            <p role="status" className="sr-only">
                {warned ? `Plus que ${clock} secondes.` : ""}
            </p>
        </div>
    );
}
