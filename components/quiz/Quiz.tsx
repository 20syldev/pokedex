"use client";

import { useMemo } from "react";

import { QuizRound } from "@/components/quiz/QuizRound";
import { QuizSetup } from "@/components/quiz/QuizSetup";
import { QuizSummary } from "@/components/quiz/QuizSummary";
import { useI18n } from "@/hooks/useI18n";
import { useQuiz } from "@/hooks/useQuiz";
import type { QuizFact } from "@/lib/quizFacts";
import { localizeQuestion } from "@/lib/quizLocale";

// Column of every screen of the quiz, not selectable, the whole width from 1024 px
const FRAME = "game-surface mx-auto w-full max-w-2xl lg:max-w-none";

interface QuizProps {
    facts: readonly QuizFact[];
}

/**
 * Controller of the quiz: start screen, questions, then the end screen.
 *
 * It chooses which screen to show from the state of useQuiz, wires the callbacks and writes the
 * questions in the language on screen.
 *
 * @param facts - Fact sheets of the 1025 Pokemon built on the server
 */
export function Quiz({ facts }: QuizProps) {
    const quiz = useQuiz(facts);
    const i18n = useI18n();
    const current = useMemo(
        () => quiz.question && localizeQuestion(quiz.question, facts, i18n),
        [quiz.question, facts, i18n],
    );

    if (quiz.phase === "setup" || quiz.run === null) {
        return (
            <div className={FRAME}>
                <QuizSetup onStart={quiz.start} />
            </div>
        );
    }

    if (quiz.phase === "done") {
        return (
            <div className={FRAME}>
                <QuizSummary
                    run={quiz.run}
                    questions={quiz.questions.map((item) => localizeQuestion(item, facts, i18n))}
                    answers={quiz.answers}
                    previousBest={quiz.previousBest}
                    best={quiz.best}
                    timeUp={quiz.timeLeft === 0}
                    onRestart={quiz.restart}
                    onChangeMode={quiz.quit}
                />
            </div>
        );
    }

    return current ? (
        <div className={FRAME}>
            <QuizRound
                key={`${quiz.key}-${quiz.index}`}
                run={quiz.run}
                question={current}
                index={quiz.index}
                result={quiz.result}
                timeLeft={quiz.timeLeft}
                ready={quiz.ready}
                over={quiz.over}
                valueAt={quiz.valueAt}
                onAnswer={quiz.answer}
                onNext={quiz.next}
                onStop={quiz.stop}
            />
        </div>
    ) : null;
}
