import { describe, expect, it } from "vitest";

import { getAll, summarize } from "../pokemon";
import {
    answerReward,
    createQuestion,
    createSession,
    DEFAULT_QUIZ_PREFS,
    EMPTY_PROGRESS,
    feedbackMessage,
    getDifficulty,
    isPerfect,
    PERFECT_BONUS,
    pickDistractors,
    poolFor,
    QUIZ_OPTIONS,
    QUIZ_ROUNDS,
    type QuizEntry,
    quizReward,
    recordAnswer,
    recordBest,
    sanitizeQuizPrefs,
    scoreMessage,
    shuffle,
    similarity,
} from "../quiz";
import { createRandom } from "../random";

const ENTRIES: QuizEntry[] = getAll().map((pokemon) => ({
    ...summarize(pokemon),
    generation: pokemon.generation,
}));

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

describe("questions and sessions", () => {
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

    it("builds a session of distinct answers inside the difficulty", () => {
        const session = createSession(ENTRIES, "kanto", QUIZ_ROUNDS, createRandom(5));
        const answers = session.map((question) => question.answer.id);

        expect(session).toHaveLength(QUIZ_ROUNDS);
        expect(new Set(answers).size).toBe(QUIZ_ROUNDS);

        for (const question of session) {
            expect(question.options.every((entry) => entry.id <= 151)).toBe(true);
        }
    });

    it("is reproducible with a seed and different across seeds", () => {
        const first = createSession(ENTRIES, "all", QUIZ_ROUNDS, createRandom(11));
        const again = createSession(ENTRIES, "all", QUIZ_ROUNDS, createRandom(11));
        const other = createSession(ENTRIES, "all", QUIZ_ROUNDS, createRandom(12));

        expect(first).toEqual(again);
        expect(first).not.toEqual(other);
    });

    it("caps the rounds by the size of the pool", () => {
        const small = ENTRIES.slice(0, 3);

        expect(createSession(small, "kanto", QUIZ_ROUNDS, createRandom(1))).toHaveLength(3);
    });
});

describe("score and reward", () => {
    it("tracks streaks and the best streak", () => {
        let progress = EMPTY_PROGRESS;

        for (const correct of [true, true, false, true]) progress = recordAnswer(progress, correct);

        expect(progress).toEqual({ answered: 4, correct: 3, streak: 1, bestStreak: 2 });
        expect(EMPTY_PROGRESS.answered).toBe(0);
    });

    it("gives one coin per good answer and a bonus for a flawless session", () => {
        expect(quizReward(7, 10)).toEqual({ base: 7, bonus: 0, total: 7 });
        expect(quizReward(10, 10)).toEqual({
            base: 10,
            bonus: PERFECT_BONUS,
            total: 10 + PERFECT_BONUS,
        });
        expect(quizReward(0, 10).total).toBe(0);
        expect(isPerfect(0, 0)).toBe(false);
    });

    it("credits answer by answer the same total as the session reward", () => {
        const run = (results: boolean[]) => {
            let progress = EMPTY_PROGRESS;
            let coins = 0;

            for (const correct of results) {
                progress = recordAnswer(progress, correct);
                coins += answerReward(correct, progress, results.length);
            }

            return coins;
        };

        expect(run(Array(10).fill(true))).toBe(quizReward(10, 10).total);
        expect(run([true, false, true, true, false, true, true, true, true, true])).toBe(
            quizReward(8, 10).total,
        );
        expect(run(Array(10).fill(false))).toBe(0);
    });
});

describe("messages", () => {
    it("names the Pokemon in every outcome", () => {
        expect(feedbackMessage("correct", "Bulbizarre")).toBe("Bravo, c’est Bulbizarre !");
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
        ).toEqual({ difficulty: "all", timer: true, best: { kanto: 10, gen3: 0, all: 6 } });
    });

    it("records a personal best only when it is beaten", () => {
        const better = recordBest(DEFAULT_QUIZ_PREFS, "kanto", 7);

        expect(better.best.kanto).toBe(7);
        expect(recordBest(better, "kanto", 7)).toBe(better);
        expect(recordBest(better, "kanto", 3)).toBe(better);
        expect(recordBest(better, "all", 1).best).toEqual({ kanto: 7, gen3: 0, all: 1 });
    });
});
