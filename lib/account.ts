import { type BoosterGuarantee, type BoosterState, isRarity, type Rarity } from "./boosters";
import type { CollectionState } from "./collection";
import { isPokemonId, TEAM_SIZE } from "./constants";
import type { Message } from "./i18n";
import { type MeadowState, sanitizeMeadow } from "./meadow";
import {
    QUIZ_DIFFICULTIES,
    QUIZ_MODES,
    type QuizModeId,
    type QuizPrefs,
    sanitizeQuizPrefs,
} from "./quiz";

export interface AccountState {
    coins: number;
    day: string;
    lastDaily: string;
    sinceRare: number;
    opened: number;
    cards: Record<number, number>;
    records: Record<string, number>;
    earned: { quiz: number; explore: number };
    limits: { quiz: number; explore: number };
    dailyChallenge: string;
    imported: boolean;
}

export interface Session {
    username: string;
    csrf: string;
    state: AccountState;
}

export interface ServerCard {
    id: number;
    rarity: Rarity;
    holo: boolean;
    isNew: boolean;
    copies: number;
}

export interface ServerPack {
    cards: ServerCard[];
    guarantee: BoosterGuarantee;
}

export interface SavedTeam {
    id: number;
    name: string;
    ids: number[];
    createdAt: string;
}

export interface LocalGame {
    capDay: string;
    capEarned: number;
    dailyDay: string;
    declinedImport: boolean;
}

export interface AccountMemory {
    member: string;
    games: Record<string, LocalGame>;
}

export type MemberMeadows = Record<string, MeadowState>;

export interface ImportFields {
    [key: string]: string | number;
    coins: number;
    lastDaily: string;
    sinceRare: number;
    opened: number;
    cards: string;
    records: string;
}

// Name of the window event that asks the account dialog to open
export const ACCOUNT_EVENT = "pokedex:account-open";

// Name of the window event that asks for the offer to import the game of the browser
export const IMPORT_EVENT = "pokedex:import-open";

// Shape of a username, as on the server
export const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,20}$/;

// Shortest and longest password the server accepts
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 200;

// Longest name of a saved team, as on the PHP site
export const TEAM_NAME_MAX = 40;

// Accounts whose device-side counters are kept, the oldest are forgotten
export const REMEMBERED_ACCOUNTS = 10;

// Device-side counters of an account never used on this device
export const EMPTY_LOCAL_GAME: LocalGame = {
    capDay: "",
    capEarned: 0,
    dailyDay: "",
    declinedImport: false,
};

// Memory of a visitor who never logged in on this device
export const EMPTY_ACCOUNT_MEMORY: AccountMemory = { member: "", games: {} };

/**
 * Reads an object of an answer or of storage, whatever its shape.
 *
 * @param value - Any parsed JSON value
 * @returns The value as a record, empty when it is not an object
 */
function record(value: unknown): Record<string, unknown> {
    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

/**
 * Reads a count.
 *
 * @param value - Any parsed JSON value
 * @returns The value when it is a non-negative integer, otherwise 0
 */
function count(value: unknown): number {
    return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

/**
 * Reads a text.
 *
 * @param value - Any parsed JSON value
 * @returns The value when it is a string, otherwise an empty one
 */
function text(value: unknown): string {
    return typeof value === "string" ? value : "";
}

/**
 * Reads the state object of the contract.
 *
 * @param value - The "state" of an answer
 * @returns The state, or null when it lacks the balance or the day of the server
 */
function parseState(value: unknown): AccountState | null {
    const state = record(value);

    if (typeof state.coins !== "number" || !/^\d{4}-\d{2}-\d{2}$/.test(text(state.day))) {
        return null;
    }

    const cards: Record<number, number> = {};
    const records: Record<string, number> = {};
    const earned = record(state.earned);
    const limits = record(state.limits);

    for (const [key, copies] of Object.entries(record(state.cards))) {
        const id = Number(key);

        if (isPokemonId(id)) cards[id] = count(copies);
    }

    for (const [key, score] of Object.entries(record(state.records))) records[key] = count(score);

    return {
        coins: count(state.coins),
        day: text(state.day),
        lastDaily: text(state.lastDaily),
        sinceRare: count(state.sinceRare),
        opened: count(state.opened),
        cards,
        records,
        earned: { quiz: count(earned.quiz), explore: count(earned.explore) },
        limits: { quiz: count(limits.quiz), explore: count(limits.explore) },
        dailyChallenge: text(state.dailyChallenge),
        imported: state.imported === true,
    };
}

/**
 * Reads a session answer of me, register, login, import, daily, booster or earn.
 *
 * @param data - Body of a successful answer
 * @returns The session, "guest" when nobody is logged in, or null when the body is not the contract
 */
export function parseSession(data: Record<string, unknown>): Session | "guest" | null {
    if (data.account === null) return "guest";

    const username = text(record(data.account).username);
    const csrf = text(data.csrf);
    const state = parseState(data.state);

    return username && csrf && state ? { username, csrf, state } : null;
}

/**
 * Reads the pack of a booster answer.
 *
 * @param data - Body of a successful booster answer
 * @returns The cards in reveal order with the guarantee, or null when there are none
 */
export function parsePack(data: Record<string, unknown>): ServerPack | null {
    const pack = record(data.pack);
    const list = Array.isArray(pack.cards) ? pack.cards : [];
    const cards = list.flatMap((value: unknown): ServerCard[] => {
        const card = record(value);

        if (!isPokemonId(card.id) || !isRarity(card.rarity)) return [];

        return [
            {
                id: card.id,
                rarity: card.rarity,
                holo: card.holo === true,
                isNew: card.isNew === true,
                copies: Math.max(1, count(card.copies)),
            },
        ];
    });
    const guarantee =
        pack.guarantee === "uncommon" || pack.guarantee === "pity" ? pack.guarantee : "none";

    return cards.length > 0 ? { cards, guarantee } : null;
}

/**
 * Reads the list of saved teams.
 *
 * @param data - Body of a successful teams answer
 * @returns The teams with at least one known Pokemon, or null when the body has no list
 */
export function parseTeams(data: Record<string, unknown>): SavedTeam[] | null {
    if (!Array.isArray(data.teams)) return null;

    return data.teams.flatMap((value: unknown): SavedTeam[] => {
        const team = record(value);
        const ids = Array.isArray(team.ids) ? team.ids.filter(isPokemonId) : [];

        if (ids.length === 0) return [];

        return [
            {
                id: count(team.id),
                name: text(team.name),
                ids: ids.slice(0, TEAM_SIZE),
                createdAt: text(team.createdAt),
            },
        ];
    });
}

/**
 * Builds the collection of a logged in visitor from the server state and what is not sent yet.
 *
 * @param state - Last state of the server
 * @param pending - Coins won and Pokemon seen that the server does not know yet
 * @returns A collection with the same shape as the one of a guest
 */
export function accountCollection(
    state: AccountState,
    pending: { coins: number; seen: readonly number[] },
): CollectionState {
    const caught: Record<number, number> = {};
    const seen = new Set<number>(pending.seen.filter(isPokemonId));

    for (const [key, copies] of Object.entries(state.cards)) {
        const id = Number(key);

        seen.add(id);

        if (copies > 0) caught[id] = copies;
    }

    return {
        seen: [...seen].sort((a, b) => a - b),
        caught,
        coins: state.coins + pending.coins,
        lastDaily: state.lastDaily,
    };
}

/**
 * Builds the booster counters of a logged in visitor.
 *
 * @param state - Last state of the server
 * @returns The pity counter and the packs opened
 */
export function accountBoosters(state: AccountState): BoosterState {
    return { sinceRare: state.sinceRare, opened: state.opened };
}

/**
 * Names a quiz record the way the server keeps it.
 *
 * @param mode - Quiz mode
 * @param difficulty - Quiz difficulty
 * @returns The "mode:difficulty" key
 */
export function recordKey(mode: QuizModeId, difficulty: string): string {
    return `${mode}:${difficulty}`;
}

/**
 * Lists every record of some quiz preferences that holds a score.
 *
 * @param prefs - Preferences with the records of the guest or of the account
 * @returns Pairs of "mode:difficulty" key and score
 */
export function recordList(prefs: QuizPrefs): [string, number][] {
    return QUIZ_MODES.flatMap(({ id: mode }) =>
        QUIZ_DIFFICULTIES.flatMap(({ id }): [string, number][] => {
            const score = mode === "classic" ? prefs.best[id] : prefs.records[mode][id];

            return score > 0 ? [[recordKey(mode, id), score]] : [];
        }),
    );
}

/**
 * Builds the quiz preferences of a logged in visitor.
 *
 * Mode, difficulty and timer stay those of the device. Records come from the account, the daily
 * challenge from the account or from an attempt started here, and the limit of the endless modes
 * is counted on the device for this account.
 *
 * @param device - Preferences of the device
 * @param state - Last state of the server
 * @param pending - Records that the server does not know yet
 * @param local - Device-side counters of the account
 * @returns Preferences with the same shape as those of a guest
 */
export function accountQuizPrefs(
    device: QuizPrefs,
    state: AccountState,
    pending: Readonly<Record<string, number>>,
    local: LocalGame,
): QuizPrefs {
    // Best score of a mode for each difficulty
    const scores = (mode: QuizModeId) =>
        Object.fromEntries(
            QUIZ_DIFFICULTIES.map(({ id }) => {
                const key = recordKey(mode, id);

                return [id, Math.max(state.records[key] ?? 0, pending[key] ?? 0)];
            }),
        );

    return sanitizeQuizPrefs({
        difficulty: device.difficulty,
        timer: device.timer,
        mode: device.mode,
        best: scores("classic"),
        records: {
            survival: scores("survival"),
            timeAttack: scores("timeAttack"),
            daily: scores("daily"),
        },
        dailyDay: local.dailyDay > state.dailyChallenge ? local.dailyDay : state.dailyChallenge,
        capDay: local.capDay,
        capEarned: local.capEarned,
    });
}

/**
 * Builds the meadow of a logged in visitor: the spots of the page, the day and coins of the server.
 *
 * @param field - Rustling spots of this visit
 * @param state - Last state of the server
 * @param pending - Coins of the tall grass that the server does not know yet
 * @returns A meadow with the same shape as the one of a guest
 */
export function accountMeadow(
    field: MeadowState,
    state: AccountState,
    pending: number,
): MeadowState {
    return {
        ...field,
        day: state.day,
        earned: Math.min(state.limits.explore, state.earned.explore + pending),
    };
}

/**
 * Tells whether an account has a game, which closes the import for good.
 *
 * Pokemon only seen and saved teams do not count.
 *
 * @param state - Last state of the server
 * @returns True when the server would refuse an import
 */
export function hasAccountGame(state: AccountState): boolean {
    return (
        state.imported ||
        state.coins > 0 ||
        state.opened > 0 ||
        state.lastDaily !== "" ||
        state.dailyChallenge !== "" ||
        state.earned.quiz > 0 ||
        state.earned.explore > 0 ||
        Object.values(state.cards).some((copies) => copies > 0) ||
        Object.values(state.records).some((score) => score > 0)
    );
}

/**
 * Tells whether the browser holds a game worth copying to an account.
 *
 * Pokemon only seen do not count, so a visitor who only browsed is not asked anything.
 *
 * @param collection - Collection of the guest
 * @param boosters - Booster counters of the guest
 * @param prefs - Quiz preferences of the guest
 * @returns True when there are coins, caught Pokemon, a daily claim, a pack or a record
 */
export function hasGuestGame(
    collection: CollectionState,
    boosters: BoosterState,
    prefs: QuizPrefs,
): boolean {
    return (
        collection.coins > 0 ||
        Object.keys(collection.caught).length > 0 ||
        collection.lastDaily !== "" ||
        boosters.opened > 0 ||
        recordList(prefs).length > 0
    );
}

/**
 * Encodes the game of the browser as the fields of import.php.
 *
 * @param collection - Collection of the guest
 * @param boosters - Booster counters of the guest
 * @param prefs - Quiz preferences of the guest
 * @returns The six fields, cards written "25.2-26.0" and records "classic:kanto:8,..."
 */
export function importFields(
    collection: CollectionState,
    boosters: BoosterState,
    prefs: QuizPrefs,
): ImportFields {
    return {
        coins: collection.coins,
        lastDaily: /^\d{4}-\d{2}-\d{2}$/.test(collection.lastDaily) ? collection.lastDaily : "",
        sinceRare: boosters.sinceRare,
        opened: boosters.opened,
        cards: collection.seen.map((id) => `${id}.${collection.caught[id] ?? 0}`).join("-"),
        records: recordList(prefs)
            .map(([key, score]) => `${key}:${score}`)
            .join(","),
    };
}

/**
 * Validates the account memory read from storage.
 *
 * @param raw - Parsed JSON of any shape
 * @returns A usable memory, anything unusable is dropped
 */
export function sanitizeAccountMemory(raw: unknown): AccountMemory {
    const value = record(raw);
    const games = Object.entries(record(value.games))
        .slice(-REMEMBERED_ACCOUNTS)
        .map(([username, entry]): [string, LocalGame] => {
            const game = record(entry);

            return [
                username,
                {
                    capDay: text(game.capDay),
                    capEarned: count(game.capEarned),
                    dailyDay: text(game.dailyDay),
                    declinedImport: game.declinedImport === true,
                },
            ];
        });

    return { member: text(value.member), games: Object.fromEntries(games) };
}

/**
 * Validates the meadows of the members read from storage.
 *
 * @param raw - Parsed JSON of any shape
 * @returns A usable meadow for each of the last accounts, by username
 */
export function sanitizeMemberMeadows(raw: unknown): MemberMeadows {
    return Object.fromEntries(
        Object.entries(record(raw))
            .slice(-REMEMBERED_ACCOUNTS)
            .map(([username, meadow]) => [username, sanitizeMeadow(meadow)]),
    );
}

/**
 * Gives the meadow of an account on this device.
 *
 * A username may be spelled like a property every object has, only own entries count.
 *
 * @param all - Meadows of the members
 * @param username - Account
 * @param fallback - Meadow of an account that never played here
 * @returns The stored meadow, or the fallback
 */
export function meadowOf(all: MemberMeadows, username: string, fallback: MeadowState): MeadowState {
    return Object.hasOwn(all, username) ? all[username] : fallback;
}

/**
 * Stores the meadow of an account, forgetting the accounts that played longest ago.
 *
 * @param all - Meadows of the members
 * @param username - Account
 * @param meadow - Its meadow
 * @returns The new meadows, this account last
 */
export function keepMeadow(
    all: MemberMeadows,
    username: string,
    meadow: MeadowState,
): MemberMeadows {
    const others = Object.entries(all).filter(([name]) => name !== username);

    return Object.fromEntries([...others.slice(1 - REMEMBERED_ACCOUNTS), [username, meadow]]);
}

/**
 * Asks the sign in dialog to open, from any button of the page.
 *
 * @param mode - "login" to sign in, "register" to create an account
 */
export function openAccountDialog(mode: "login" | "register" = "login"): void {
    window.dispatchEvent(new CustomEvent(ACCOUNT_EVENT, { detail: mode }));
}

/**
 * Checks the fields of the account forms with the rules of the server, before sending them.
 *
 * @param mode - "login" or "register"
 * @param fields - Typed username, password and, to register, the password again
 * @returns The sentence of each wrong field, an empty object when all are fine
 */
export function checkCredentials(
    mode: "login" | "register",
    fields: { username: string; password: string; confirmation: string },
): Partial<Record<"username" | "password" | "confirmation", Message>> {
    const { username, password, confirmation } = fields;
    const errors: Partial<Record<"username" | "password" | "confirmation", Message>> = {};
    const length = [...password].length;

    if (mode === "login") {
        if (!username.trim()) errors.username = { key: "account.usernameMissing" };
        if (!password) errors.password = { key: "account.passwordMissing" };

        return errors;
    }

    if (!USERNAME_PATTERN.test(username.trim())) {
        errors.username = { key: "account.usernameRule" };
    }

    if (length < PASSWORD_MIN || length > PASSWORD_MAX) {
        const values = { min: PASSWORD_MIN, max: PASSWORD_MAX };

        errors.password = { key: "account.passwordLength", values };
    } else if (confirmation !== password) {
        errors.confirmation = { key: "account.passwordMismatch" };
    }

    return errors;
}
