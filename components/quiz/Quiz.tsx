"use client";

import { QuizRound } from "@/components/quiz/QuizRound";
import { QuizSetup } from "@/components/quiz/QuizSetup";
import { QuizSummary } from "@/components/quiz/QuizSummary";
import { useQuiz } from "@/hooks/useQuiz";
import { useQuizPrefs } from "@/hooks/useQuizPrefs";
import type { QuizEntry } from "@/lib/quiz";

// Readable column for every screen of the quiz, centered on wide screens
const FRAME = "mx-auto w-full max-w-2xl";

interface QuizProps {
    entries: readonly QuizEntry[];
}

/**
 * Controller of the silhouette quiz: start screen, questions, then the end screen.
 *
 * It only chooses which screen to show from the state of useQuiz and wires the callbacks.
 *
 * @param entries - Compact list of the 1025 Pokemon (id, French name, types, generation) built on the server
 */
export function Quiz({ entries }: QuizProps) {
    const quiz = useQuiz(entries);
    const prefs = useQuizPrefs();

    if (quiz.phase === "setup" || quiz.difficulty === null) {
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
                    difficulty={quiz.difficulty}
                    questions={quiz.questions}
                    answers={quiz.answers}
                    progress={quiz.progress}
                    reward={quiz.reward}
                    best={prefs.best[quiz.difficulty]}
                    onRestart={quiz.restart}
                    onChangeDifficulty={quiz.quit}
                />
            </div>
        );
    }

    return quiz.question ? (
        <div className={FRAME}>
            <QuizRound
                key={quiz.index}
                question={quiz.question}
                index={quiz.index}
                total={quiz.total}
                progress={quiz.progress}
                result={quiz.result}
                timer={quiz.timer}
                onAnswer={quiz.answer}
                onNext={quiz.next}
            />
        </div>
    ) : null;
}
