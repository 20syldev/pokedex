"use client";

import { ArrowRight } from "lucide-react";
import { Fragment } from "react";

import { Phrase } from "@/components/Phrase";
import { PokemonImage } from "@/components/PokemonImage";
import { Silhouette } from "@/components/quiz/Silhouette";
import { useI18n } from "@/hooks/useI18n";
import { type GameQuestion, QUIZ_MASK } from "@/lib/quizQuestions";

interface QuestionStageProps {
    question: GameQuestion;
    revealed: boolean;
}

// Room of the picture, the same for every kind so the answers start at the same height
const STAGE = "h-[min(20dvh,10rem)] sm:h-[min(30dvh,15rem)] lg:h-[min(44dvh,22rem)]";

/**
 * What a question shows above its answers.
 *
 * A silhouette, the artwork of the Pokemon asked about, or its description with the hidden words
 * drawn as blanks. An evolution adds the next form once answered, without moving anything. A
 * comparison has no stage, its pictures are in the answers.
 *
 * @param question - Question on screen
 * @param revealed - True once answered
 * @returns The stage, or null for a comparison
 */
export function QuestionStage({ question, revealed }: QuestionStageProps) {
    const i18n = useI18n();
    const { kind, subject, choices, answerId } = question;

    switch (kind) {
        case "silhouette":
            return (
                <Silhouette
                    id={subject.id}
                    name={subject.name}
                    revealed={revealed}
                    className={STAGE}
                />
            );

        case "type":
        case "weakness":
            return <Silhouette id={subject.id} name={subject.name} revealed className={STAGE} />;

        case "evolution": {
            if (!revealed) {
                return (
                    <Silhouette id={subject.id} name={subject.name} revealed className={STAGE} />
                );
            }

            const next = choices.find((choice) => choice.id === answerId)?.label ?? "";

            return (
                <div
                    role="img"
                    aria-label={i18n.t("quiz.evolvesInto", { name: subject.name, next })}
                    className={`flex w-full items-center justify-center gap-3 overflow-hidden rounded-3xl bg-secondary shadow-screen ${STAGE}`}
                >
                    <PokemonImage
                        id={subject.id}
                        name={subject.name}
                        decorative
                        className="h-[70%] max-w-[38%]"
                    />
                    <ArrowRight aria-hidden="true" className="size-7 shrink-0" />
                    <PokemonImage
                        id={answerId}
                        name={next}
                        decorative
                        priority
                        className="pop h-[88%] max-w-[46%]"
                    />
                </div>
            );
        }

        case "flavor":
            return (
                <blockquote className="flex min-h-[min(20dvh,10rem)] items-center justify-center rounded-3xl bg-secondary p-5 text-center text-lg leading-relaxed shadow-screen sm:min-h-[min(30dvh,15rem)] lg:min-h-[min(44dvh,22rem)]">
                    <p>
                        {(subject.clue ?? "").split(QUIZ_MASK).map((part, position) => (
                            <Fragment key={position}>
                                {position > 0 ? (
                                    <span className="mx-0.5 inline-block w-12 border-b-2 border-foreground">
                                        <span className="sr-only">{i18n.t("quiz.hiddenWord")}</span>
                                    </span>
                                ) : null}
                                <Phrase>{part}</Phrase>
                            </Fragment>
                        ))}
                    </p>
                </blockquote>
            );

        default:
            return null;
    }
}
