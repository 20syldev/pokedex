export type CoinKind = "quiz" | "explore";

export type BatchKind = CoinKind | "seen" | "records";

export interface Cargo {
    quiz: number;
    explore: number;
    seen: number[];
    records: Record<string, number>;
}

export interface Outbox {
    queued: Cargo;
    flying: Cargo;
    sentAt: Partial<Record<BatchKind, number>>;
    challenge: number | null;
    challengeFlying: number;
}

export type Batch =
    | { kind: "quiz"; amount: number }
    | { kind: "explore"; amount: number }
    | { kind: "challenge"; amount: number }
    | { kind: "seen"; ids: number[] }
    | { kind: "records"; records: [string, number][] };

// Shortest time between two sends of the same kind, far under the rate limit of the server
export const BATCH_MS = 10_000;

// Most coins earn.php accepts in one request
export const EARN_REQUEST_MAX = 100;

// Most coins the server pays for the daily challenge
export const CHALLENGE_MAX = 35;

// Kinds sent by the clock, the daily challenge is sent only when its run ends
export const BATCH_KINDS: readonly BatchKind[] = ["quiz", "explore", "seen", "records"];

// Nothing waiting and nothing sent
export const EMPTY_OUTBOX: Outbox = {
    queued: { quiz: 0, explore: 0, seen: [], records: {} },
    flying: { quiz: 0, explore: 0, seen: [], records: {} },
    sentAt: {},
    challenge: null,
    challengeFlying: 0,
};

/**
 * Merges two sets of records, the best score of each wins.
 *
 * @param a - First records
 * @param b - Second records
 * @returns New records holding both
 */
function bestOf(
    a: Readonly<Record<string, number>>,
    b: Readonly<Record<string, number>>,
): Record<string, number> {
    const merged = { ...a };

    for (const [key, score] of Object.entries(b)) merged[key] = Math.max(score, merged[key] ?? 0);

    return merged;
}

/**
 * Queues coins won in a game.
 *
 * @param outbox - Current outbox
 * @param kind - Game that paid
 * @param amount - Coins won
 * @param room - Coins the day limit of the account still allows
 * @returns The new outbox, the same object when nothing fits
 */
export function queueCoins(outbox: Outbox, kind: CoinKind, amount: number, room: number): Outbox {
    const added = Math.floor(Math.min(amount, room));

    if (!(added > 0)) return outbox;

    const queued = { ...outbox.queued, [kind]: outbox.queued[kind] + added };

    return { ...outbox, queued };
}

/**
 * Adds coins to the daily challenge of the current run, which is sent once when the run ends.
 *
 * A run that earned nothing still counts, so the account knows the challenge was played.
 *
 * @param outbox - Current outbox
 * @param amount - Coins won, 0 for a wrong answer
 * @returns The new outbox
 */
export function queueChallenge(outbox: Outbox, amount: number): Outbox {
    const total = (outbox.challenge ?? 0) + Math.max(0, Math.floor(amount));

    return { ...outbox, challenge: Math.min(CHALLENGE_MAX, total) };
}

/**
 * Queues Pokemon the account has not seen yet.
 *
 * @param outbox - Current outbox
 * @param ids - National dex numbers
 * @returns The new outbox, the same object when all were already waiting
 */
export function queueSeen(outbox: Outbox, ids: readonly number[]): Outbox {
    const waiting = new Set(pendingSeen(outbox));
    const fresh = [...new Set(ids)].filter((id) => !waiting.has(id));

    if (fresh.length === 0) return outbox;

    const queued = { ...outbox.queued, seen: [...outbox.queued.seen, ...fresh] };

    return { ...outbox, queued };
}

/**
 * Queues a quiz record, only the best score of a key is sent.
 *
 * @param outbox - Current outbox
 * @param key - "mode:difficulty"
 * @param score - Score reached
 * @returns The new outbox, the same object when a better score is already waiting
 */
export function queueRecord(outbox: Outbox, key: string, score: number): Outbox {
    if (score <= (pendingRecords(outbox)[key] ?? 0)) return outbox;

    const records = { ...outbox.queued.records, [key]: score };

    return { ...outbox, queued: { ...outbox.queued, records } };
}

/**
 * Tells how many coins of a game the server does not know yet.
 *
 * @param outbox - Current outbox
 * @param kind - Game
 * @returns The coins queued and being sent
 */
export function pendingOf(outbox: Outbox, kind: CoinKind): number {
    return outbox.queued[kind] + outbox.flying[kind];
}

/**
 * Tells how many coins of every game the server does not know yet.
 *
 * @param outbox - Current outbox
 * @returns The coins queued and being sent, the daily challenge included
 */
export function pendingCoins(outbox: Outbox): number {
    return (
        pendingOf(outbox, "quiz") +
        pendingOf(outbox, "explore") +
        (outbox.challenge ?? 0) +
        outbox.challengeFlying
    );
}

/**
 * Lists the seen Pokemon the server does not know yet.
 *
 * @param outbox - Current outbox
 * @returns National dex numbers
 */
export function pendingSeen(outbox: Outbox): number[] {
    return [...outbox.queued.seen, ...outbox.flying.seen];
}

/**
 * Gives the records the server does not know yet.
 *
 * @param outbox - Current outbox
 * @returns Best waiting score of each "mode:difficulty"
 */
export function pendingRecords(outbox: Outbox): Record<string, number> {
    return bestOf(outbox.queued.records, outbox.flying.records);
}

/**
 * Takes what is due to be sent of one kind.
 *
 * A kind is due when nothing of it is being sent and BATCH_MS have passed since the last send.
 * Forcing skips both rules, for the end of a session and a page being hidden.
 *
 * @param outbox - Current outbox
 * @param kind - Kind to send
 * @param now - Current time in milliseconds
 * @param force - Sends whatever the clock says
 * @returns The new outbox and the batch, or null when there is nothing to send
 */
export function takeBatch(
    outbox: Outbox,
    kind: BatchKind,
    now: number,
    force: boolean = false,
): { outbox: Outbox; batch: Batch } | null {
    const { queued, flying, sentAt } = outbox;
    const last = sentAt[kind];
    const busy =
        kind === "quiz" || kind === "explore"
            ? flying[kind] > 0
            : kind === "seen"
              ? flying.seen.length > 0
              : Object.keys(flying.records).length > 0;

    if (!force && (busy || (last !== undefined && now - last < BATCH_MS))) return null;

    const times = { ...sentAt, [kind]: now };

    if (kind === "quiz" || kind === "explore") {
        const amount = Math.min(queued[kind], EARN_REQUEST_MAX);

        if (amount === 0) return null;

        return {
            batch: { kind, amount },
            outbox: {
                ...outbox,
                sentAt: times,
                queued: { ...queued, [kind]: queued[kind] - amount },
                flying: { ...flying, [kind]: flying[kind] + amount },
            },
        };
    }

    if (kind === "seen") {
        if (queued.seen.length === 0) return null;

        return {
            batch: { kind, ids: queued.seen },
            outbox: {
                ...outbox,
                sentAt: times,
                queued: { ...queued, seen: [] },
                flying: { ...flying, seen: [...flying.seen, ...queued.seen] },
            },
        };
    }

    const records = Object.entries(queued.records);

    if (records.length === 0) return null;

    return {
        batch: { kind, records },
        outbox: {
            ...outbox,
            sentAt: times,
            queued: { ...queued, records: {} },
            flying: { ...flying, records: bestOf(flying.records, queued.records) },
        },
    };
}

/**
 * Takes the daily challenge of the run that just ended.
 *
 * @param outbox - Current outbox
 * @returns The new outbox and the batch, or null when no rewarded run is waiting
 */
export function takeChallenge(outbox: Outbox): { outbox: Outbox; batch: Batch } | null {
    if (outbox.challenge === null) return null;

    return {
        batch: { kind: "challenge", amount: outbox.challenge },
        outbox: {
            ...outbox,
            challenge: null,
            challengeFlying: outbox.challengeFlying + outbox.challenge,
        },
    };
}

/**
 * Forgets a batch once the server has answered it, accepted or refused.
 *
 * @param outbox - Current outbox
 * @param batch - Batch that was sent
 * @returns The new outbox
 */
export function landBatch(outbox: Outbox, batch: Batch): Outbox {
    const { flying } = outbox;

    if (batch.kind === "challenge") {
        return { ...outbox, challengeFlying: Math.max(0, outbox.challengeFlying - batch.amount) };
    }

    if (batch.kind === "quiz" || batch.kind === "explore") {
        const left = Math.max(0, flying[batch.kind] - batch.amount);

        return { ...outbox, flying: { ...flying, [batch.kind]: left } };
    }

    if (batch.kind === "seen") {
        const sent = new Set(batch.ids);

        return {
            ...outbox,
            flying: { ...flying, seen: flying.seen.filter((id) => !sent.has(id)) },
        };
    }

    const sent = Object.fromEntries(batch.records);
    const records = Object.fromEntries(
        Object.entries(flying.records).filter(([key, score]) => score > (sent[key] ?? 0)),
    );

    return { ...outbox, flying: { ...flying, records } };
}

/**
 * Puts back a batch that never reached the server, to be sent again later.
 *
 * @param outbox - Current outbox
 * @param batch - Batch that was not delivered
 * @returns The new outbox
 */
export function returnBatch(outbox: Outbox, batch: Batch): Outbox {
    const landed = landBatch(outbox, batch);
    const { queued } = landed;

    if (batch.kind === "challenge") return queueChallenge(landed, batch.amount);

    if (batch.kind === "quiz" || batch.kind === "explore") {
        return {
            ...landed,
            queued: { ...queued, [batch.kind]: queued[batch.kind] + batch.amount },
        };
    }

    if (batch.kind === "seen") return queueSeen(landed, batch.ids);

    const records = bestOf(queued.records, Object.fromEntries(batch.records));

    return { ...landed, queued: { ...queued, records } };
}

/**
 * Forgets the coins of a game still waiting, once the server says its day limit is reached.
 *
 * @param outbox - Current outbox
 * @param kind - Game whose limit is reached
 * @returns The new outbox
 */
export function dropCoins(outbox: Outbox, kind: CoinKind): Outbox {
    return { ...outbox, queued: { ...outbox.queued, [kind]: 0 } };
}
