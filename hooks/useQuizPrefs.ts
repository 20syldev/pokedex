import { useCallback, useMemo } from "react";

import { useHydrated } from "@/hooks/useHydrated";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import {
    DEFAULT_QUIZ_PREFS,
    type QuizDifficultyId,
    type QuizPrefs,
    recordBest,
    sanitizeQuizPrefs,
} from "@/lib/quiz";
import { createPersistentStore } from "@/lib/store";

// Quiz preferences and personal bests, persisted under "pokedex:quiz:v1"
export const quizPrefsStore = createPersistentStore<QuizPrefs>({
    name: "quiz",
    version: 1,
    initial: DEFAULT_QUIZ_PREFS,
    sanitize: sanitizeQuizPrefs,
});

/**
 * Reads and edits the quiz preferences: difficulty, optional timer and best score per difficulty.
 *
 * Until ready is true every value is the default, so server render and hydration agree.
 *
 * @returns difficulty, timer, best, ready, setDifficulty(id), setTimer(on) and saveScore(difficulty, score) which keeps only a better score
 */
export function useQuizPrefs() {
    const prefs = usePersistentStore(quizPrefsStore);
    const ready = useHydrated();

    const setDifficulty = useCallback((difficulty: QuizDifficultyId) => {
        quizPrefsStore.update((current) => ({ ...current, difficulty }));
    }, []);

    const setTimer = useCallback((timer: boolean) => {
        quizPrefsStore.update((current) => ({ ...current, timer }));
    }, []);

    const saveScore = useCallback((difficulty: QuizDifficultyId, score: number) => {
        quizPrefsStore.update((current) => recordBest(current, difficulty, score));
    }, []);

    return useMemo(
        () => ({
            difficulty: prefs.difficulty,
            timer: prefs.timer,
            best: prefs.best,
            ready,
            setDifficulty,
            setTimer,
            saveScore,
        }),
        [prefs, ready, setDifficulty, setTimer, saveScore],
    );
}
