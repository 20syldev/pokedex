import { useSyncExternalStore } from "react";

import { type AccountMemory, EMPTY_ACCOUNT_MEMORY, sanitizeAccountMemory } from "@/lib/account";
import { API_URL, createApi } from "@/lib/api";
import { localDateKey } from "@/lib/collection";
import { createAccountSession } from "@/lib/session";
import { createPersistentStore } from "@/lib/store";

// Account memory, persisted under "pokedex:account:v1": who was logged in and a few device counters
export const accountStore = createPersistentStore<AccountMemory>({
    name: "account",
    version: 1,
    initial: EMPTY_ACCOUNT_MEMORY,
    sanitize: sanitizeAccountMemory,
});

// The one account session of the page, off when the build has no back end
export const account = createAccountSession({
    api: createApi(API_URL),
    memory: accountStore,
    enabled: API_URL !== "",
});

/**
 * Follows the account session.
 *
 * @returns status ("off", "checking", "guest", "member" or "unreachable"), username, server (state of a member, else null), outbox, local (device counters of the account) and resolving (true while a former member is being identified)
 */
export function useAccount() {
    return useSyncExternalStore(account.subscribe, account.getSnapshot, account.getServerSnapshot);
}

/**
 * Gives the day that rules the daily rewards: the one of the server for a member, else the one of the device.
 *
 * @returns The day as "YYYY-MM-DD"
 */
export function currentDay(): string {
    return account.getSnapshot().server?.day ?? localDateKey();
}
