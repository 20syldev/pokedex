import { describe, expect, it } from "vitest";

import {
    BATCH_MS,
    dropCoins,
    EMPTY_OUTBOX,
    landBatch,
    pendingCoins,
    pendingRecords,
    pendingSeen,
    queueChallenge,
    queueCoins,
    queueRecord,
    queueSeen,
    returnBatch,
    takeBatch,
    takeChallenge,
} from "../outbox";

describe("coins", () => {
    it("never queues more than the day limit allows", () => {
        expect(pendingCoins(queueCoins(EMPTY_OUTBOX, "quiz", 10, 4))).toBe(4);
        expect(queueCoins(EMPTY_OUTBOX, "quiz", 10, 0)).toBe(EMPTY_OUTBOX);
        expect(queueCoins(EMPTY_OUTBOX, "quiz", 0, 50)).toBe(EMPTY_OUTBOX);
    });

    it("sends a kind at most once every ten seconds unless forced", () => {
        const first = takeBatch(queueCoins(EMPTY_OUTBOX, "explore", 5, 100), "explore", 1000)!;

        expect(first.batch).toEqual({ kind: "explore", amount: 5 });

        const more = queueCoins(landBatch(first.outbox, first.batch), "explore", 3, 100);

        expect(takeBatch(more, "explore", 1000 + BATCH_MS - 1)).toBeNull();
        expect(takeBatch(more, "explore", 1000 + BATCH_MS)?.batch).toEqual({
            kind: "explore",
            amount: 3,
        });
        expect(takeBatch(more, "explore", 1001, true)).not.toBeNull();
    });

    it("cuts a request at what the server accepts", () => {
        const outbox = queueCoins(EMPTY_OUTBOX, "quiz", 150, 600);
        const taken = takeBatch(outbox, "quiz", 0)!;

        expect(taken.batch).toEqual({ kind: "quiz", amount: 100 });
        expect(pendingCoins(taken.outbox)).toBe(150);
    });

    it("waits for the answer before sending more of a kind", () => {
        const taken = takeBatch(queueCoins(EMPTY_OUTBOX, "quiz", 5, 100), "quiz", 0)!;
        const more = queueCoins(taken.outbox, "quiz", 5, 100);

        expect(takeBatch(more, "quiz", BATCH_MS * 2)).toBeNull();
    });

    it("keeps what did not reach the server and forgets what a full limit refused", () => {
        const taken = takeBatch(queueCoins(EMPTY_OUTBOX, "quiz", 5, 100), "quiz", 0)!;
        const back = returnBatch(taken.outbox, taken.batch);

        expect(back.queued.quiz).toBe(5);
        expect(back.flying.quiz).toBe(0);
        expect(pendingCoins(dropCoins(back, "quiz"))).toBe(0);
    });
});

describe("daily challenge", () => {
    it("adds up the run and caps it", () => {
        const outbox = queueChallenge(queueChallenge(EMPTY_OUTBOX, 30), 30);
        const taken = takeChallenge(outbox)!;

        expect(taken.batch).toEqual({ kind: "challenge", amount: 35 });
        expect(pendingCoins(taken.outbox)).toBe(35);
        expect(pendingCoins(landBatch(taken.outbox, taken.batch))).toBe(0);
        expect(takeChallenge(taken.outbox)).toBeNull();
    });

    it("sends a run that earned nothing, so it counts as played", () => {
        expect(takeChallenge(queueChallenge(EMPTY_OUTBOX, 0))?.batch).toEqual({
            kind: "challenge",
            amount: 0,
        });
        expect(takeChallenge(EMPTY_OUTBOX)).toBeNull();
    });
});

describe("seen and records", () => {
    it("sends each Pokemon once", () => {
        const taken = takeBatch(queueSeen(EMPTY_OUTBOX, [4, 4, 1]), "seen", 0)!;

        expect(taken.batch).toEqual({ kind: "seen", ids: [4, 1] });
        expect(queueSeen(taken.outbox, [1])).toBe(taken.outbox);
        expect(pendingSeen(landBatch(taken.outbox, taken.batch))).toEqual([]);
        expect(pendingSeen(returnBatch(taken.outbox, taken.batch))).toEqual([4, 1]);
    });

    it("keeps the best score of each record", () => {
        const outbox = queueRecord(queueRecord(EMPTY_OUTBOX, "survival:all", 3), "survival:all", 9);

        expect(queueRecord(outbox, "survival:all", 5)).toBe(outbox);

        const taken = takeBatch(outbox, "records", 0)!;
        const better = queueRecord(taken.outbox, "survival:all", 11);

        expect(pendingRecords(better)).toEqual({ "survival:all": 11 });
        expect(pendingRecords(landBatch(better, taken.batch))).toEqual({ "survival:all": 11 });
        expect(pendingRecords(returnBatch(taken.outbox, taken.batch))).toEqual({
            "survival:all": 9,
        });
    });
});
