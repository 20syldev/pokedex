import { describe, expect, it } from "vitest";

import { chainIds, getChainOf } from "../evolution";
import { statTotal } from "../format";
import { getAll, getById } from "../pokemon";
import { looksAlike, poolFor, QUIZ_DIFFICULTIES, QUIZ_OPTIONS, QUIZ_ROUNDS } from "../quiz";
import { buildQuizFacts, type QuizFact } from "../quizFacts";
import {
    createDailyQuestions,
    createQuestionFor,
    createQuestions,
    dailySeed,
    type GameQuestion,
    QUESTION_KINDS,
} from "../quizQuestions";
import { createRandom } from "../random";
import { multiplier, POKEMON_TYPES } from "../typechart";

// Facts of the whole dex, built once
const FACTS = buildQuizFacts(getAll());

// Time allowed to the tests that draw thousands of questions, in milliseconds
const SLOW = 120_000;

/**
 * Lists the choices of a question that are right, judged from the raw dataset only.
 *
 * @param question - Question to check
 * @returns The ids of every right choice, exactly one for a sound question
 */
function rightChoices(question: GameQuestion): number[] {
    const { kind, subject, choices } = question;
    const ids = choices.map((choice) => choice.id);
    const pokemon = getById(subject.id)!;
    const best = (value: (id: number) => number) => {
        const top = Math.max(...ids.map(value));

        return ids.filter((id) => value(id) === top);
    };

    switch (kind) {
        case "silhouette":
            return ids.filter((id) => id === subject.id || looksAlike(id, subject.id));

        case "flavor": {
            const family = chainIds(getChainOf(subject.id)!.chain);

            return ids.filter((id) => family.includes(id) || subject.mentions.includes(id));
        }

        case "evolution": {
            const family = chainIds(getChainOf(subject.id)!.chain);

            return ids.filter((id) => family.includes(id));
        }

        case "type":
            return ids.filter((id) => pokemon.types.includes(POKEMON_TYPES[id]));

        case "weakness":
            return ids.filter((id) => multiplier(POKEMON_TYPES[id], pokemon.types) > 1);

        case "heaviest":
            return best((id) => getById(id)!.weight);

        case "tallest":
            return best((id) => getById(id)!.height);

        case "strongest":
            return best((id) => statTotal(getById(id)!.stats));
    }
}

/**
 * Checks that a question has four distinct choices and one right answer, the announced one.
 *
 * @param question - Question to check
 */
function check(question: GameQuestion) {
    const { kind, subject, choices, answerId } = question;
    const context = `${kind} ${subject.id} ${choices.map((choice) => choice.id).join(",")}`;

    expect(choices, context).toHaveLength(QUIZ_OPTIONS);
    expect(new Set(choices.map((choice) => choice.id)).size, context).toBe(QUIZ_OPTIONS);
    expect(new Set(choices.map((choice) => choice.label)).size, context).toBe(QUIZ_OPTIONS);
    expect(rightChoices(question), context).toEqual([answerId]);

    if (kind === "flavor") expect(subject.clue, context).not.toBeNull();

    if (kind === "evolution") {
        const chain = getChainOf(subject.id)!;
        const pending = [chain.chain];
        let children: number[] = [];

        while (pending.length > 0) {
            const node = pending.pop()!;

            if (node.id === subject.id) children = node.children.map((child) => child.id);

            pending.push(...node.children);
        }

        expect(children, context).toEqual([answerId]);
    }

    if (kind === "weakness") {
        for (const choice of choices) {
            expect(subject.altered, context).not.toContain(choice.type);
        }
    }
}

describe("every question about every Pokemon", () => {
    it.each(QUESTION_KINDS)(
        "has one right answer: %s",
        (kind) => {
            let built = 0;

            for (const subject of FACTS) {
                const random = createRandom(subject.id);
                const question = createQuestionFor(kind, subject, FACTS, random);

                if (!question) continue;

                check(question);
                built += 1;
            }

            expect(built).toBeGreaterThan(kind === "evolution" ? 350 : 800);
        },
        SLOW,
    );

    it("never offers two Pokemon sharing a silhouette", () => {
        for (const id of [100, 101, 266, 311, 963, 964]) {
            for (let seed = 0; seed < 200; seed += 1) {
                const random = createRandom(seed);

                check(createQuestionFor("silhouette", FACTS[id - 1], FACTS, random)!);
            }
        }
    });

    it("refuses the kinds a Pokemon cannot be asked", () => {
        const ask = (kind: "evolution" | "flavor", fact: QuizFact) =>
            createQuestionFor(kind, fact, FACTS, createRandom(1));

        expect(ask("evolution", FACTS[133 - 1])).toBeNull();
        expect(ask("evolution", FACTS[128 - 1])).toBeNull();
        expect(ask("flavor", FACTS[795 - 1])).toBeNull();
    });
});

describe("mixed sessions", () => {
    it.each(QUIZ_DIFFICULTIES.map((difficulty) => difficulty.id))(
        "stay sound over many seeds in %s",
        (difficulty) => {
            const pool = new Set(poolFor(FACTS, difficulty).map((fact) => fact.id));

            for (let seed = 0; seed < 100; seed += 1) {
                const questions = createQuestions(FACTS, difficulty, 16, createRandom(seed));
                const subjects = questions.map((question) => question.subject.id);

                expect(questions).toHaveLength(16);
                expect(new Set(subjects).size).toBe(16);
                expect(new Set(questions.slice(0, 8).map((q) => q.kind)).size).toBe(8);

                questions.forEach((question, index) => {
                    check(question);
                    expect(question.kind).not.toBe(questions[index - 1]?.kind);

                    for (const choice of question.choices) {
                        if (choice.type === null) expect(pool.has(choice.id)).toBe(true);
                    }
                });
            }
        },
        SLOW,
    );

    it(
        "can be fed for ever, past the size of the pool",
        () => {
            const random = createRandom(7);
            const questions: GameQuestion[] = [];

            while (questions.length < 200) {
                questions.push(...createQuestions(FACTS, "kanto", 20, random, questions));
            }

            expect(questions).toHaveLength(200);

            questions.forEach((question, index) => {
                const recent = questions.slice(Math.max(0, index - 40), index);

                check(question);
                expect(recent.map((other) => other.subject.id)).not.toContain(question.subject.id);
            });
        },
        SLOW,
    );

    it("returns nothing when there is no Pokemon to ask about", () => {
        expect(createQuestions([], "all", 5, createRandom(1))).toEqual([]);
    });
});

describe("daily challenge", () => {
    it("gives everybody the same questions on a day, and others the next day", () => {
        const today = createDailyQuestions(FACTS, "2026-12-16");

        expect(today).toHaveLength(QUIZ_ROUNDS);
        expect(createDailyQuestions(buildQuizFacts(getAll()), "2026-12-16")).toEqual(today);
        expect(createDailyQuestions(FACTS, "2026-12-17")).not.toEqual(today);
        today.forEach(check);
    });

    it("keeps a stable seed", () => {
        expect(dailySeed("2026-12-16")).toBe(dailySeed("2026-12-16"));
        expect(dailySeed("2026-12-16")).not.toBe(dailySeed("2026-12-17"));
    });
});
