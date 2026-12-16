import { useCallback, useMemo } from "react";

import { account, useAccount } from "@/hooks/useAccount";
import { useHydrated } from "@/hooks/useHydrated";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import { accountQuizPrefs, type AccountState, type LocalGame, recordList } from "@/lib/account";
import { type Outbox, pendingRecords } from "@/lib/outbox";
import {
    DEFAULT_QUIZ_PREFS,
    type QuizDifficultyId,
    type QuizModeId,
    type QuizPrefs,
    sanitizeQuizPrefs,
} from "@/lib/quiz";
import { createLayeredStore, createPersistentStore, memoLast } from "@/lib/store";

// Quiz preferences, records and daily limits of the device, persisted under "pokedex:quiz:v1"
export const localQuizStore = createPersistentStore<QuizPrefs>({
    name: "quiz",
    version: 1,
    initial: DEFAULT_QUIZ_PREFS,
    sanitize: sanitizeQuizPrefs,
});

// Quiz preferences of a member, rebuilt only when their sources change
const memberPrefs = memoLast(
    (device: QuizPrefs, server: AccountState, outbox: Outbox, local: LocalGame) =>
        accountQuizPrefs(device, server, pendingRecords(outbox), local),
);

// Preferences in use: for a member the records and daily limits are those of the account
export const quizPrefsStore = createLayeredStore(localQuizStore, {
    active: () => account.isMember(),
    read: (device) => {
        const { server, outbox, local } = account.getSnapshot();

        return memberPrefs(device, server!, outbox, local);
    },
    write: (next, base) => {
        const device = base.getSnapshot();
        const { mode, difficulty, timer, capDay, capEarned, dailyDay } = next;
        const { local } = account.getSnapshot();

        // How to play belongs to the device, what was won does not
        if (mode !== device.mode || difficulty !== device.difficulty || timer !== device.timer) {
            base.set({ ...device, mode, difficulty, timer });
        }

        recordList(next).forEach(([key, score]) => account.record(key, score));

        if (
            capDay !== local.capDay ||
            capEarned !== local.capEarned ||
            dailyDay !== local.dailyDay
        ) {
            account.keep({ capDay, capEarned, dailyDay });
        }
    },
    subscribe: (listener) => account.subscribe(listener),
});

/**
 * Reads and edits the quiz preferences: mode, difficulty and optional timer.
 *
 * Until ready is true every value is the default, so server render and hydration agree. Records and
 * daily limits are written by useQuiz as the answers come.
 *
 * @returns prefs (everything saved), ready, setMode(mode), setDifficulty(id) and setTimer(on)
 */
export function useQuizPrefs() {
    const prefs = usePersistentStore(quizPrefsStore);
    const { resolving } = useAccount();
    const ready = useHydrated() && !resolving;

    const setMode = useCallback((mode: QuizModeId) => {
        quizPrefsStore.update((current) => ({ ...current, mode }));
    }, []);

    const setDifficulty = useCallback((difficulty: QuizDifficultyId) => {
        quizPrefsStore.update((current) => ({ ...current, difficulty }));
    }, []);

    const setTimer = useCallback((timer: boolean) => {
        quizPrefsStore.update((current) => ({ ...current, timer }));
    }, []);

    return useMemo(
        () => ({ prefs, ready, setMode, setDifficulty, setTimer }),
        [prefs, ready, setMode, setDifficulty, setTimer],
    );
}
