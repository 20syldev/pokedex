import type { PokemonType } from "@/types/pokemon";

import { formatCount, formatHeight, formatMultiplier, formatWeight, typeName } from "./format";
import {
    createQuestion,
    pickDistractors,
    poolFor,
    QUIZ_OPTIONS,
    QUIZ_ROUNDS,
    type QuizDifficultyId,
    shuffle,
} from "./quiz";
import type { QuizFact } from "./quizFacts";
import { createRandom, type Random } from "./random";
import { multiplier, POKEMON_TYPES } from "./typechart";

export type QuestionKind =
    | "silhouette"
    | "type"
    | "flavor"
    | "evolution"
    | "heaviest"
    | "tallest"
    | "strongest"
    | "weakness";

export interface QuizChoice {
    id: number;
    label: string;
    type: PokemonType | null;
    detail: string | null;
}

export interface GameQuestion {
    kind: QuestionKind;
    subject: QuizFact;
    prompt: string;
    choices: QuizChoice[];
    answerId: number;
}

interface Comparison {
    value: (fact: QuizFact) => number;
    limit: (best: number) => number;
    format: (value: number) => string;
}

// Placeholder of a hidden word in a description
export const QUIZ_MASK = "???";

// Every kind of question a session mixes
export const QUESTION_KINDS: readonly QuestionKind[] = [
    "silhouette",
    "type",
    "flavor",
    "evolution",
    "heaviest",
    "tallest",
    "strongest",
    "weakness",
];

// Difficulty of the daily challenge, fixed so that everybody gets the same questions
export const DAILY_DIFFICULTY: QuizDifficultyId = "gen3";

// Highest value a wrong choice may reach: the right one leads by a clear margin, never by a hair
const COMPARISONS: Record<"heaviest" | "tallest" | "strongest", Comparison> = {
    heaviest: {
        value: (fact) => fact.weight,
        limit: (best) => Math.min(best / 1.2, best - 1),
        format: formatWeight,
    },
    tallest: {
        value: (fact) => fact.height,
        limit: (best) => Math.min(best / 1.2, best - 0.19),
        format: formatHeight,
    },
    strongest: {
        value: (fact) => fact.total,
        limit: (best) => best - 30,
        format: formatCount,
    },
};

// Wrong choices of a comparison are drawn among this many closest ones, so they stay plausible
const CLOSEST = 60;

/**
 * Turns a Pokemon into a choice.
 *
 * @param fact - Pokemon offered
 * @param detail - Text shown once the question is answered
 * @returns The choice, identified by the dex number
 */
function pokemonChoice(fact: QuizFact, detail: string | null = null): QuizChoice {
    return { id: fact.id, label: fact.name, type: null, detail };
}

/**
 * Turns a type into a choice.
 *
 * @param type - Type offered
 * @param detail - Text shown once the question is answered
 * @returns The choice, identified by the position of the type in POKEMON_TYPES
 */
function typeChoice(type: PokemonType, detail: string | null = null): QuizChoice {
    return { id: POKEMON_TYPES.indexOf(type), label: typeName(type), type, detail };
}

/**
 * Puts a question together with its choices in a random order.
 *
 * @param kind - Kind of question
 * @param subject - Pokemon the question is about, the right choice for a comparison
 * @param prompt - French question
 * @param right - The only right choice
 * @param wrong - The other choices
 * @param random - Random source
 * @returns The question, or null when there are not enough wrong choices
 */
function assemble(
    kind: QuestionKind,
    subject: QuizFact,
    prompt: string,
    right: QuizChoice,
    wrong: readonly QuizChoice[],
    random: Random,
): GameQuestion | null {
    if (wrong.length < QUIZ_OPTIONS - 1) return null;

    const choices = shuffle([right, ...wrong.slice(0, QUIZ_OPTIONS - 1)], random);

    return { kind, subject, prompt, choices, answerId: right.id };
}

/**
 * Builds a question of a given kind about a given Pokemon, with exactly one right choice.
 *
 * @param kind - Kind of question
 * @param subject - Pokemon asked about, it belongs to the pool
 * @param pool - Pokemon of the difficulty, they provide the wrong choices
 * @param random - Random source
 * @returns The question, or null when this Pokemon cannot be asked this kind of question
 */
export function createQuestionFor(
    kind: QuestionKind,
    subject: QuizFact,
    pool: readonly QuizFact[],
    random: Random,
): GameQuestion | null {
    const { name, types } = subject;
    const strangers = () => pool.filter((fact) => fact.family !== subject.family);

    const draw = (answer: QuizFact, candidates: readonly QuizFact[]) =>
        pickDistractors(answer, candidates, QUIZ_OPTIONS - 1, random).map((entry) =>
            pokemonChoice(entry as QuizFact),
        );

    switch (kind) {
        case "silhouette": {
            const { options } = createQuestion(subject, pool, random);
            const choices = options.map((entry) => pokemonChoice(entry as QuizFact));

            if (choices.length < QUIZ_OPTIONS) return null;

            const prompt = "Qui est ce Pokémon ?";

            return { kind, subject, prompt, choices, answerId: subject.id };
        }

        case "type": {
            const right = types[Math.floor(random() * types.length)];
            const wrong = shuffle(
                POKEMON_TYPES.filter((type) => !types.includes(type)),
                random,
            );

            return assemble(
                kind,
                subject,
                `Lequel de ces types ${name} possède-t-il ?`,
                typeChoice(right),
                wrong.map((type) => typeChoice(type)),
                random,
            );
        }

        case "flavor": {
            if (subject.clue === null) return null;

            const candidates = strangers().filter((fact) => !subject.mentions.includes(fact.id));

            return assemble(
                kind,
                subject,
                "De quel Pokémon parle cette description ?",
                pokemonChoice(subject),
                draw(subject, candidates),
                random,
            );
        }

        case "evolution": {
            const next = pool.find((fact) => fact.id === subject.evolvesTo);

            if (!next) return null;

            return assemble(
                kind,
                subject,
                `En quel Pokémon évolue ${name} ?`,
                pokemonChoice(next),
                draw(next, strangers()),
                random,
            );
        }

        case "weakness": {
            const sure = POKEMON_TYPES.filter((type) => !subject.altered.includes(type));
            const strong = sure.filter((type) => multiplier(type, types) > 1);

            if (strong.length === 0) return null;

            const right = strong[Math.floor(random() * strong.length)];
            const wrong = shuffle(
                sure.filter((type) => multiplier(type, types) <= 1),
                random,
            );
            const choice = (type: PokemonType) =>
                typeChoice(type, formatMultiplier(multiplier(type, types)));

            return assemble(
                kind,
                subject,
                `Quel type d’attaque est super efficace contre ${name} ?`,
                choice(right),
                wrong.map(choice),
                random,
            );
        }

        default: {
            const { value, limit, format } = COMPARISONS[kind];
            const highest = limit(value(subject));
            const lower = pool
                .filter((fact) => value(fact) <= highest)
                .sort((a, b) => value(b) - value(a) || a.id - b.id)
                .slice(0, CLOSEST);
            const choice = (fact: QuizFact) => pokemonChoice(fact, format(value(fact)));
            const prompts = {
                heaviest: "Lequel de ces Pokémon est le plus lourd ?",
                tallest: "Lequel de ces Pokémon est le plus grand ?",
                strongest: "Lequel de ces Pokémon a le plus haut total de statistiques ?",
            };

            return assemble(
                kind,
                subject,
                prompts[kind],
                choice(subject),
                shuffle(lower, random)
                    .slice(0, QUIZ_OPTIONS - 1)
                    .map(choice),
                random,
            );
        }
    }
}

/**
 * Draws new questions that mix every kind, to start a session or to feed an endless one.
 *
 * Kinds come by shuffled rounds of all of them, never twice in a row. A Pokemon is not asked about
 * again while it is among the last questions, as many as half the pool.
 *
 * @param facts - Every fact sheet, see buildQuizFacts
 * @param difficulty - Difficulty id, it picks the pool
 * @param count - How many new questions to draw
 * @param random - Random source, Math.random in the app and a seeded one for the daily challenge
 * @param previous - Questions already asked in this session
 * @returns Only the new questions, fewer than count when the pool is too small to build any
 */
export function createQuestions(
    facts: readonly QuizFact[],
    difficulty: QuizDifficultyId,
    count: number,
    random: Random,
    previous: readonly GameQuestion[] = [],
): GameQuestion[] {
    const pool = poolFor(facts, difficulty) as QuizFact[];
    const memory = Math.max(1, Math.floor(pool.length / 2));
    const asked = [...previous];
    let bag: QuestionKind[] = [];
    let empty = 0;

    while (asked.length < previous.length + count && empty < QUESTION_KINDS.length) {
        if (bag.length === 0) {
            bag = shuffle(QUESTION_KINDS, random);

            if (bag[0] === asked.at(-1)?.kind) bag.push(bag.shift() as QuestionKind);
        }

        const kind = bag.shift() as QuestionKind;
        const used = new Set(asked.slice(-memory).map((question) => question.subject.id));
        let question: GameQuestion | null = null;

        for (const subject of shuffle(pool, random)) {
            if (!used.has(subject.id)) question = createQuestionFor(kind, subject, pool, random);

            if (question) break;
        }

        if (question) asked.push(question);

        empty = question ? 0 : empty + 1;
    }

    return asked.slice(previous.length);
}

/**
 * Turns a day into a seed, with the FNV-1a hash.
 *
 * @param day - Day key "YYYY-MM-DD"
 * @returns An unsigned 32 bit integer
 */
export function dailySeed(day: string): number {
    let hash = 0x811c9dc5;

    for (const character of `pokedex-quiz:${day}`) {
        hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193) >>> 0;
    }

    return hash;
}

/**
 * Builds the daily challenge: the same questions, choices and order for everybody on a given day.
 *
 * @param facts - Every fact sheet, in dex order
 * @param day - Day key "YYYY-MM-DD", see localDateKey
 * @returns QUIZ_ROUNDS questions
 */
export function createDailyQuestions(facts: readonly QuizFact[], day: string): GameQuestion[] {
    return createQuestions(facts, DAILY_DIFFICULTY, QUIZ_ROUNDS, createRandom(dailySeed(day)));
}
