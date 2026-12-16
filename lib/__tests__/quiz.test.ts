import { describe, expect, it } from "vitest";

import { getAll, summarize } from "../pokemon";
import {
    bestFor,
    createQuestion,
    DEFAULT_QUIZ_PREFS,
    EMPTY_PROGRESS,
    feedbackMessage,
    getDifficulty,
    isPerfect,
    pickDistractors,
    poolFor,
    QUIZ_OPTIONS,
    QUIZ_ROUNDS,
    type QuizEntry,
    recordAnswer,
    recordBest,
    sanitizeQuizPrefs,
    scoreMessage,
    shuffle,
    similarity,
} from "../quiz";
import { createRandom } from "../random";

// Quiz entries of the whole dex
const ENTRIES: QuizEntry[] = getAll().map((pokemon) => ({
    ...summarize(pokemon),
    generation: pokemon.generation,
}));

// First entry, used as a known subject
const BULBASAUR = ENTRIES[0];

describe("shuffle", () => {
    it("keeps every item, leaves the input alone and replays for a seed", () => {
        const input = [1, 2, 3, 4, 5, 6, 7, 8];
        const result = shuffle(input, createRandom(3));

        expect([...result].sort((a, b) => a - b)).toEqual(input);
        expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
        expect(result).toEqual(shuffle(input, createRandom(3)));
    });
});

describe("pools", () => {
    it("caps the generation by difficulty", () => {
        expect(poolFor(ENTRIES, "kanto")).toHaveLength(151);
        expect(poolFor(ENTRIES, "gen3")).toHaveLength(386);
        expect(poolFor(ENTRIES, "all")).toHaveLength(1025);
    });

    it("falls back to Kanto for an unknown difficulty", () => {
        expect(getDifficulty("nope" as never).id).toBe("kanto");
    });
});

describe("distractors", () => {
    const pool = poolFor(ENTRIES, "all");

    it("weights shared types and generation", () => {
        const charmander = ENTRIES[3];
        const squirtle = ENTRIES[6];
        const charizard = ENTRIES[5];

        expect(similarity(BULBASAUR, BULBASAUR)).toBe(1 + 6 + 2);
        expect(similarity(charmander, charizard)).toBeGreaterThan(similarity(charmander, squirtle));
    });

    it("never returns the answer, never repeats", () => {
        for (let seed = 0; seed < 50; seed += 1) {
            const picked = pickDistractors(BULBASAUR, pool, 3, createRandom(seed));
            const ids = picked.map((entry) => entry.id);

            expect(ids).toHaveLength(3);
            expect(new Set(ids).size).toBe(3);
            expect(ids).not.toContain(BULBASAUR.id);
        }
    });

    it("returns fewer entries when the pool is too small", () => {
        expect(pickDistractors(BULBASAUR, [BULBASAUR, ENTRIES[1]], 3, createRandom(1))).toEqual([
            ENTRIES[1],
        ]);
        expect(pickDistractors(BULBASAUR, [], 3, createRandom(1))).toEqual([]);
    });

    it("favours similar Pokemon over many draws", () => {
        let shared = 0;
        let draws = 0;

        for (let seed = 0; seed < 300; seed += 1) {
            for (const entry of pickDistractors(BULBASAUR, pool, 3, createRandom(seed))) {
                draws += 1;

                if (entry.types.some((type) => BULBASAUR.types.includes(type))) shared += 1;
            }
        }

        const share = pool.filter((entry) =>
            entry.types.some((type) => BULBASAUR.types.includes(type)),
        ).length;

        expect(shared / draws).toBeGreaterThan((share / pool.length) * 1.5);
    });
});

describe("questions", () => {
    it("builds a question with four distinct options including the answer", () => {
        const question = createQuestion(BULBASAUR, poolFor(ENTRIES, "kanto"), createRandom(9));

        expect(question.options).toHaveLength(QUIZ_OPTIONS);
        expect(new Set(question.options.map((entry) => entry.id)).size).toBe(QUIZ_OPTIONS);
        expect(question.options.map((entry) => entry.id)).toContain(BULBASAUR.id);
    });

    it("spreads the position of the right answer", () => {
        const positions = new Set<number>();

        for (let seed = 0; seed < 40; seed += 1) {
            const question = createQuestion(BULBASAUR, ENTRIES, createRandom(seed));

            positions.add(question.options.findIndex((entry) => entry.id === BULBASAUR.id));
        }

        expect(positions.size).toBe(QUIZ_OPTIONS);
    });
});

describe("score and reward", () => {
    it("tracks streaks and the best streak", () => {
        let progress = EMPTY_PROGRESS;

        for (const correct of [true, true, false, true]) progress = recordAnswer(progress, correct);

        expect(progress).toEqual({ answered: 4, correct: 3, streak: 1, bestStreak: 2 });
        expect(EMPTY_PROGRESS.answered).toBe(0);
    });

    it("calls a session flawless only with every question right", () => {
        expect(isPerfect(10, 10)).toBe(true);
        expect(isPerfect(9, 10)).toBe(false);
        expect(isPerfect(0, 0)).toBe(false);
    });
});

describe("messages", () => {
    it("names the Pokemon in every outcome", () => {
        expect(feedbackMessage("correct", "Bulbizarre")).toBe("Bravo, c’est Bulbizarre\u00a0!");
        expect(feedbackMessage("wrong", "Bulbizarre")).toBe("Raté, c’était Bulbizarre.");
        expect(feedbackMessage("timeout", "Bulbizarre")).toContain("Bulbizarre");
    });

    it("adapts the congratulation to the score", () => {
        const lines = [10, 8, 5, 2].map((score) => scoreMessage(score, 10));

        expect(new Set(lines).size).toBe(4);
    });
});

describe("preferences", () => {
    it("falls back to the defaults on bad input", () => {
        expect(sanitizeQuizPrefs(null)).toBe(DEFAULT_QUIZ_PREFS);
        expect(sanitizeQuizPrefs("x")).toBe(DEFAULT_QUIZ_PREFS);
        expect(sanitizeQuizPrefs({ difficulty: "nope", timer: "yes", best: 3 })).toEqual(
            DEFAULT_QUIZ_PREFS,
        );
    });

    it("keeps valid values and clamps scores", () => {
        expect(
            sanitizeQuizPrefs({
                difficulty: "all",
                timer: true,
                best: { kanto: 99, gen3: -1, all: 6 },
            }),
        ).toEqual({
            ...DEFAULT_QUIZ_PREFS,
            difficulty: "all",
            timer: true,
            best: { kanto: 10, gen3: 0, all: 6 },
        });
    });

    it("migrates preferences saved before the game modes without losing a record", () => {
        const stored = { difficulty: "gen3", timer: true, best: { kanto: 9, gen3: 7, all: 4 } };

        expect(sanitizeQuizPrefs(stored)).toEqual({ ...DEFAULT_QUIZ_PREFS, ...stored });
    });

    it("reads back the new fields and drops the bad ones", () => {
        const prefs = sanitizeQuizPrefs({
            mode: "survival",
            records: { survival: { all: 42 }, daily: { gen3: 99 }, timeAttack: 3 },
            dailyDay: "2026-12-16",
            capDay: "yesterday",
            capEarned: -5,
        });

        expect(prefs.mode).toBe("survival");
        expect(bestFor(prefs, "survival", "all")).toBe(42);
        expect(bestFor(prefs, "daily", "gen3")).toBe(QUIZ_ROUNDS);
        expect(bestFor(prefs, "timeAttack", "all")).toBe(0);
        expect([prefs.dailyDay, prefs.capDay, prefs.capEarned]).toEqual(["2026-12-16", "", 0]);
    });

    it("keeps one record per mode and difficulty", () => {
        const prefs = recordBest(DEFAULT_QUIZ_PREFS, "all", 30, "survival");

        expect(bestFor(prefs, "survival", "all")).toBe(30);
        expect(bestFor(prefs, "classic", "all")).toBe(0);
        expect(recordBest(prefs, "all", 12, "survival")).toBe(prefs);
    });

    it("records a personal best only when it is beaten", () => {
        const better = recordBest(DEFAULT_QUIZ_PREFS, "kanto", 7);

        expect(better.best.kanto).toBe(7);
        expect(recordBest(better, "kanto", 7)).toBe(better);
        expect(recordBest(better, "kanto", 3)).toBe(better);
        expect(recordBest(better, "all", 1).best).toEqual({ kanto: 7, gen3: 0, all: 1 });
    });
});
