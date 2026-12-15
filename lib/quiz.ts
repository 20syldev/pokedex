import type { Generation, PokemonType } from "@/types/pokemon";

import type { Random } from "./random";

export interface QuizEntry {
    id: number;
    name: string;
    types: PokemonType[];
    generation: Generation;
}

export interface QuizQuestion {
    answer: QuizEntry;
    options: QuizEntry[];
}

export type QuizDifficultyId = "kanto" | "gen3" | "all";

export interface QuizDifficulty {
    id: QuizDifficultyId;
    label: string;
    description: string;
    maxGeneration: Generation;
}

export type QuizOutcome = "correct" | "wrong" | "timeout";

export interface QuizProgress {
    answered: number;
    correct: number;
    streak: number;
    bestStreak: number;
}

export interface QuizReward {
    base: number;
    bonus: number;
    total: number;
}

export interface QuizPrefs {
    difficulty: QuizDifficultyId;
    timer: boolean;
    best: Record<QuizDifficultyId, number>;
}

// Questions in one session
export const QUIZ_ROUNDS = 10;

// Answer buttons per question, the right one included
export const QUIZ_OPTIONS = 4;

// Time given per question when the optional timer is switched on
export const QUIZ_SECONDS = 15;

// Coins added on top of the one coin per good answer for a flawless session
export const PERFECT_BONUS = 5;

// Selectable pools, from the smallest to the whole dataset
export const QUIZ_DIFFICULTIES: readonly QuizDifficulty[] = [
    {
        id: "kanto",
        label: "Kanto",
        description: "151 Pokémon, la première génération",
        maxGeneration: 1,
    },
    {
        id: "gen3",
        label: "Générations 1 à 3",
        description: "386 Pokémon, de Kanto à Hoenn",
        maxGeneration: 3,
    },
    {
        id: "all",
        label: "Tous les Pokémon",
        description: "1 025 Pokémon, toutes les générations",
        maxGeneration: 9,
    },
];

// Quiz preferences of a new visitor: Kanto, no timer, no record yet
export const DEFAULT_QUIZ_PREFS: QuizPrefs = {
    difficulty: "kanto",
    timer: false,
    best: { kanto: 0, gen3: 0, all: 0 },
};

// Progress of a session that has not started
export const EMPTY_PROGRESS: QuizProgress = {
    answered: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0,
};

/**
 * Shuffles a list with the Fisher-Yates algorithm without touching the input.
 *
 * @param items - List to shuffle
 * @param random - Random source, Math.random in the app and a seeded one in tests
 * @returns A new array with the same items in a random order
 */
export function shuffle<T>(items: readonly T[], random: Random): T[] {
    const result = [...items];

    for (let index = result.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(random() * (index + 1));

        [result[index], result[swap]] = [result[swap], result[index]];
    }

    return result;
}

/**
 * Looks up the difficulty definition of an id.
 *
 * @param id - Difficulty id
 * @returns The matching definition, Kanto when the id is unknown
 */
export function getDifficulty(id: QuizDifficultyId): QuizDifficulty {
    return QUIZ_DIFFICULTIES.find((difficulty) => difficulty.id === id) ?? QUIZ_DIFFICULTIES[0];
}

/**
 * Keeps the Pokemon allowed by a difficulty.
 *
 * @param entries - Every quiz entry, ordered or not
 * @param difficulty - Difficulty id, it caps the generation
 * @returns The entries whose generation is at most the cap of the difficulty
 */
export function poolFor(entries: readonly QuizEntry[], difficulty: QuizDifficultyId): QuizEntry[] {
    const { maxGeneration } = getDifficulty(difficulty);

    return entries.filter((entry) => entry.generation <= maxGeneration);
}

/**
 * Scores how confusable two Pokemon are, to pick wrong answers that look plausible.
 *
 * Every shared type weighs 3 and a shared generation weighs 2 on top of a base of 1, so any
 * Pokemon can still be drawn but similar ones are far more likely.
 *
 * @param a - First Pokemon
 * @param b - Second Pokemon
 * @returns A positive weight, higher for more similar Pokemon
 */
export function similarity(a: QuizEntry, b: QuizEntry): number {
    const shared = a.types.filter((type) => b.types.includes(type)).length;

    return 1 + shared * 3 + (a.generation === b.generation ? 2 : 0);
}

/**
 * Draws wrong answers for a question, favouring Pokemon of a similar type and generation.
 *
 * The draw is weighted and without replacement. The answer and any Pokemon sharing its name are
 * never returned, and fewer than count entries come back when the pool is too small.
 *
 * @param answer - The right Pokemon
 * @param pool - Pokemon allowed as distractors
 * @param count - How many wrong answers to draw
 * @param random - Random source
 * @returns The distractors in draw order
 */
export function pickDistractors(
    answer: QuizEntry,
    pool: readonly QuizEntry[],
    count: number,
    random: Random,
): QuizEntry[] {
    const candidates = pool.filter((entry) => entry.id !== answer.id && entry.name !== answer.name);
    const picked: QuizEntry[] = [];

    while (picked.length < count && candidates.length > 0) {
        const weights = candidates.map((entry) => similarity(answer, entry));
        const total = weights.reduce((sum, weight) => sum + weight, 0);

        let cursor = random() * total;
        let index = 0;

        while (index < candidates.length - 1 && cursor >= weights[index]) {
            cursor -= weights[index];
            index += 1;
        }

        picked.push(candidates[index]);
        candidates.splice(index, 1);
    }

    return picked;
}

/**
 * Builds one question: the answer mixed with plausible wrong answers.
 *
 * @param answer - The Pokemon to guess
 * @param pool - Pokemon allowed as distractors
 * @param random - Random source, it also orders the options
 * @returns The question with its options in a random order
 */
export function createQuestion(
    answer: QuizEntry,
    pool: readonly QuizEntry[],
    random: Random,
): QuizQuestion {
    const distractors = pickDistractors(answer, pool, QUIZ_OPTIONS - 1, random);

    return { answer, options: shuffle([answer, ...distractors], random) };
}

/**
 * Builds a whole session: distinct answers drawn from the pool of the difficulty.
 *
 * @param entries - Every quiz entry
 * @param difficulty - Difficulty id, it picks the pool of answers and distractors
 * @param rounds - Number of questions, capped by the size of the pool
 * @param random - Random source, Math.random in the app and a seeded one in tests
 * @returns The questions in the order they are asked
 */
export function createSession(
    entries: readonly QuizEntry[],
    difficulty: QuizDifficultyId,
    rounds: number,
    random: Random,
): QuizQuestion[] {
    const pool = poolFor(entries, difficulty);

    return shuffle(pool, random)
        .slice(0, rounds)
        .map((answer) => createQuestion(answer, pool, random));
}

/**
 * Folds one answer into the progress of a session.
 *
 * @param progress - Progress before the answer
 * @param correct - Whether the answer was right
 * @returns The new progress: a right answer extends the streak, anything else resets it
 */
export function recordAnswer(progress: QuizProgress, correct: boolean): QuizProgress {
    const streak = correct ? progress.streak + 1 : 0;

    return {
        answered: progress.answered + 1,
        correct: progress.correct + (correct ? 1 : 0),
        streak,
        bestStreak: Math.max(progress.bestStreak, streak),
    };
}

/**
 * Tells whether a finished session was flawless.
 *
 * @param correct - Number of right answers
 * @param rounds - Number of questions
 * @returns True when there was at least one question and every one was right
 */
export function isPerfect(correct: number, rounds: number): boolean {
    return rounds > 0 && correct === rounds;
}

/**
 * Computes the coins earned by a whole session.
 *
 * @param correct - Number of right answers
 * @param rounds - Number of questions
 * @returns One coin per right answer in base, plus PERFECT_BONUS for a flawless session, and the total
 */
export function quizReward(correct: number, rounds: number): QuizReward {
    const base = Math.max(0, correct);
    const bonus = isPerfect(correct, rounds) ? PERFECT_BONUS : 0;

    return { base, bonus, total: base + bonus };
}

/**
 * Computes the coins to credit right after one answer, so nothing is lost if the player leaves early.
 *
 * @param correct - Whether this answer was right
 * @param after - Progress including this answer
 * @param rounds - Number of questions in the session
 * @returns One coin for a right answer, plus the bonus on the last answer of a flawless session
 */
export function answerReward(correct: boolean, after: QuizProgress, rounds: number): number {
    const last = after.answered === rounds;
    const bonus = last && isPerfect(after.correct, rounds) ? PERFECT_BONUS : 0;

    return (correct ? 1 : 0) + bonus;
}

/**
 * Writes the spoken and visible feedback of an answer.
 *
 * @param outcome - "correct", "wrong" or "timeout" when the timer ran out
 * @param name - French name of the right Pokemon
 * @returns A short French sentence that names the Pokemon
 */
export function feedbackMessage(outcome: QuizOutcome, name: string): string {
    if (outcome === "correct") return `Bravo, c’est ${name} !`;

    if (outcome === "timeout") return `Temps écoulé, c’était ${name}.`;

    return `Raté, c’était ${name}.`;
}

/**
 * Picks the congratulation line of the end screen.
 *
 * @param correct - Number of right answers
 * @param rounds - Number of questions
 * @returns A short French sentence matching the score
 */
export function scoreMessage(correct: number, rounds: number): string {
    if (isPerfect(correct, rounds)) return "Sans faute, quel œil de maître Pokémon !";

    const ratio = rounds > 0 ? correct / rounds : 0;

    if (ratio >= 0.8) return "Excellent, vous connaissez bien vos Pokémon.";

    if (ratio >= 0.5) return "Pas mal, encore un peu d’entraînement.";

    return "Courage, le Pokédex n’attend que vous.";
}

/**
 * Validates quiz preferences read from storage.
 *
 * @param raw - Parsed JSON of any shape
 * @returns Safe preferences, falling back to the defaults field by field
 */
export function sanitizeQuizPrefs(raw: unknown): QuizPrefs {
    if (typeof raw !== "object" || raw === null) return DEFAULT_QUIZ_PREFS;

    const value = raw as Record<string, unknown>;
    const best = typeof value.best === "object" && value.best !== null ? value.best : {};
    const scores = best as Record<string, unknown>;

    const difficulty = QUIZ_DIFFICULTIES.find((item) => item.id === value.difficulty)?.id;

    const score = (id: QuizDifficultyId): number => {
        const stored = scores[id];

        return typeof stored === "number" && Number.isInteger(stored) && stored >= 0
            ? Math.min(stored, QUIZ_ROUNDS)
            : 0;
    };

    return {
        difficulty: difficulty ?? DEFAULT_QUIZ_PREFS.difficulty,
        timer: value.timer === true,
        best: { kanto: score("kanto"), gen3: score("gen3"), all: score("all") },
    };
}

/**
 * Records a session score as the personal best of a difficulty when it beats the old one.
 *
 * @param prefs - Current preferences
 * @param difficulty - Difficulty that was played
 * @param score - Right answers of the session
 * @returns New preferences, the same object when the record stands
 */
export function recordBest(
    prefs: QuizPrefs,
    difficulty: QuizDifficultyId,
    score: number,
): QuizPrefs {
    if (score <= prefs.best[difficulty]) return prefs;

    return { ...prefs, best: { ...prefs.best, [difficulty]: score } };
}
