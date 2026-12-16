"use client";

import { CircleCheck, CircleX } from "lucide-react";

import { Phrase } from "@/components/Phrase";
import { PokemonImage } from "@/components/PokemonImage";
import { TypeIcon } from "@/components/TypeIcon";
import { useI18n } from "@/hooks/useI18n";
import type { GameQuestion } from "@/lib/quizQuestions";
import { cn } from "@/lib/utils";

interface QuizChoicesProps {
    question: GameQuestion;
    revealed: boolean;
    pickedId: number | null;
    labelledBy: string;
    onPick: (id: number) => void;
}

// Keyboard shortcuts of the four answers, in display order
export const CHOICE_KEYS = ["1", "2", "3", "4"];

/**
 * The four answers of a question, as large buttons.
 *
 * Comparisons show them as a grid of cards with the artwork of each Pokemon, the other kinds as rows.
 * Once answered, the right one and a wrong pick are marked by an icon, a border and a spoken word,
 * and the values compared appear in the room they already had.
 *
 * @param question - Question on screen
 * @param revealed - True once answered
 * @param pickedId - Choice picked, null before the answer or after a timeout
 * @param labelledBy - Id of the prompt naming the group
 * @param onPick - Called with the id of the pressed choice
 */
export function QuizChoices({
    question,
    revealed,
    pickedId,
    labelledBy,
    onPick,
}: QuizChoicesProps) {
    const i18n = useI18n();
    const { kind, choices, answerId } = question;
    const cards = kind === "heaviest" || kind === "tallest" || kind === "strongest";

    return (
        <div
            role="group"
            aria-labelledby={labelledBy}
            className={cn(
                "enter-list grid gap-2",
                cards ? "min-[18rem]:grid-cols-2" : "sm:grid-cols-2",
            )}
        >
            {choices.map((choice, position) => {
                const isAnswer = choice.id === answerId;
                const isPicked = pickedId === choice.id;
                const mark =
                    revealed && isAnswer ? (
                        <>
                            <CircleCheck
                                aria-hidden="true"
                                className="size-6 shrink-0 text-success"
                            />
                            <span className="sr-only">{i18n.t("quiz.right")}</span>
                        </>
                    ) : revealed && isPicked ? (
                        <>
                            <CircleX
                                aria-hidden="true"
                                className="size-6 shrink-0 text-destructive-text"
                            />
                            <span className="sr-only">{i18n.t("quiz.yours")}</span>
                        </>
                    ) : null;

                return (
                    <button
                        key={choice.id}
                        type="button"
                        disabled={revealed}
                        aria-keyshortcuts={CHOICE_KEYS[position]}
                        onClick={() => onPick(choice.id)}
                        className={cn(
                            "relative flex w-full min-w-0 items-center rounded-2xl border-2 bg-card text-base font-semibold text-card-foreground shadow-key transition-[background-color,border-color,translate] enabled:key enabled:hover:border-primary-text enabled:hover:bg-secondary enabled:active:bg-secondary-press",
                            cards
                                ? "flex-col justify-center gap-0.5 px-2 py-2 text-center"
                                : "min-h-13 flex-wrap gap-x-3 px-[min(1rem,5vw)] py-1.5 text-left",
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
                            className={cn(
                                "hidden size-7 shrink-0 place-items-center rounded-md border-2 text-sm font-bold pointer-fine:grid",
                                cards && "absolute top-2 left-2",
                            )}
                        >
                            {CHOICE_KEYS[position]}
                        </span>
                        {cards ? (
                            <PokemonImage
                                id={choice.id}
                                name={choice.label}
                                decorative
                                priority
                                draggable={false}
                                className="size-20"
                            />
                        ) : null}
                        {choice.type ? <TypeIcon type={choice.type} className="size-6" /> : null}
                        <span className={cn("min-w-0 wrap-break-word", !cards && "grow")}>
                            <Phrase>{choice.label}</Phrase>
                        </span>
                        {choice.detail ? (
                            <span
                                className={cn(
                                    "shrink-0 text-sm tabular-nums",
                                    !revealed && "invisible",
                                )}
                            >
                                {choice.detail}
                            </span>
                        ) : null}
                        {cards ? <span className="absolute top-2 right-2">{mark}</span> : mark}
                    </button>
                );
            })}
        </div>
    );
}
