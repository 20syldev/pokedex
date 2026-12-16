"use client";

import { QuizRound } from "@/components/quiz/QuizRound";
import { QuizSetup } from "@/components/quiz/QuizSetup";
import { QuizSummary } from "@/components/quiz/QuizSummary";
import { useQuiz } from "@/hooks/useQuiz";
import type { QuizFact } from "@/lib/quizFacts";

// Readable column for every screen of the quiz, centered on wide screens and not selectable
const FRAME = "game-surface mx-auto w-full max-w-2xl";

interface QuizProps {
    facts: readonly QuizFact[];
}

/**
 * Controller of the quiz: start screen, questions, then the end screen.
 *
 * It only chooses which screen to show from the state of useQuiz and wires the callbacks.
 *
 * @param facts - Fact sheets of the 1025 Pokemon built on the server
 */
export function Quiz({ facts }: QuizProps) {
    const quiz = useQuiz(facts);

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
                    questions={quiz.questions}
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

    return quiz.question ? (
        <div className={FRAME}>
            <QuizRound
                key={`${quiz.key}-${quiz.index}`}
                run={quiz.run}
                question={quiz.question}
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
