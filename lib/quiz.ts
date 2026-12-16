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

export type QuizModeId = "classic" | "survival" | "timeAttack" | "daily";

export interface QuizMode {
    id: QuizModeId;
    label: string;
    description: string;
}

export type QuizRecords = Record<Exclude<QuizModeId, "classic">, Record<QuizDifficultyId, number>>;

export interface QuizPrefs {
    difficulty: QuizDifficultyId;
    timer: boolean;
    best: Record<QuizDifficultyId, number>;
    mode: QuizModeId;
    records: QuizRecords;
    dailyDay: string;
    capDay: string;
    capEarned: number;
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

// Silhouettes that cannot be told apart, found by overlapping the official artwork of all 1025
export const LOOKALIKES: readonly (readonly number[])[] = [
    [100, 101, 517, 577],
    [266, 268],
    [311, 312],
    [963, 964],
];

// Selectable game modes, the French texts are shown on the start screen
export const QUIZ_MODES: readonly QuizMode[] = [
    { id: "classic", label: "Classique", description: "10 questions, à votre rythme" },
    { id: "survival", label: "Survie", description: "3 vies, sans limite de questions" },
    {
        id: "timeAttack",
        label: "Contre-la-montre",
        description: "Un maximum de bonnes réponses en 60 secondes",
    },
    {
        id: "daily",
        label: "Défi du jour",
        description: "Les mêmes 10 questions pour tous, récompensé une fois par jour",
    },
];

// Quiz preferences of a new visitor: classic on Kanto, no timer, no record, nothing earned yet
export const DEFAULT_QUIZ_PREFS: QuizPrefs = {
    difficulty: "kanto",
    timer: false,
    best: { kanto: 0, gen3: 0, all: 0 },
    mode: "classic",
    records: {
        survival: { kanto: 0, gen3: 0, all: 0 },
        timeAttack: { kanto: 0, gen3: 0, all: 0 },
        daily: { kanto: 0, gen3: 0, all: 0 },
    },
    dailyDay: "",
    capDay: "",
    capEarned: 0,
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
 * Tells whether two different Pokemon share a silhouette, so they must never be offered together.
 *
 * @param a - National dex number of the first Pokemon
 * @param b - National dex number of the second Pokemon
 * @returns True when both belong to the same group of LOOKALIKES and differ
 */
export function looksAlike(a: number, b: number): boolean {
    return a !== b && LOOKALIKES.some((group) => group.includes(a) && group.includes(b));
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
    const distinct = pool.filter((entry) => !looksAlike(answer.id, entry.id));
    const distractors = pickDistractors(answer, distinct, QUIZ_OPTIONS - 1, random);

    return { answer, options: shuffle([answer, ...distractors], random) };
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
 * Reads an object found in storage, whatever its shape.
 *
 * @param value - Any parsed JSON value
 * @returns The value as a record, empty when it is not an object
 */
function asRecord(value: unknown): Record<string, unknown> {
    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

/**
 * Reads a stored count.
 *
 * @param value - Any parsed JSON value
 * @param max - Highest count accepted, larger ones are cut down to it
 * @returns The count, 0 when the value is not a non-negative integer
 */
function asCount(value: unknown, max: number = Number.MAX_SAFE_INTEGER): number {
    return typeof value === "number" && Number.isInteger(value) && value >= 0
        ? Math.min(value, max)
        : 0;
}

/**
 * Reads the best score of every difficulty.
 *
 * @param value - Any parsed JSON value
 * @param max - Highest score of the mode
 * @returns One valid score per difficulty
 */
function asScores(value: unknown, max?: number): Record<QuizDifficultyId, number> {
    const scores = asRecord(value);

    return {
        kanto: asCount(scores.kanto, max),
        gen3: asCount(scores.gen3, max),
        all: asCount(scores.all, max),
    };
}

/**
 * Reads a stored day key.
 *
 * @param value - Any parsed JSON value
 * @returns The "YYYY-MM-DD" text, empty when the value has another shape
 */
function asDay(value: unknown): string {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

/**
 * Validates quiz preferences read from storage.
 *
 * Preferences saved before the game modes hold only difficulty, timer and best: they are kept as
 * they are, best stays the record of the classic mode, and the new fields start empty.
 *
 * @param raw - Parsed JSON of any shape
 * @returns Safe preferences, falling back to the defaults field by field
 */
export function sanitizeQuizPrefs(raw: unknown): QuizPrefs {
    if (typeof raw !== "object" || raw === null) return DEFAULT_QUIZ_PREFS;

    const value = asRecord(raw);
    const records = asRecord(value.records);

    const difficulty = QUIZ_DIFFICULTIES.find((item) => item.id === value.difficulty)?.id;
    const mode = QUIZ_MODES.find((item) => item.id === value.mode)?.id;

    return {
        difficulty: difficulty ?? DEFAULT_QUIZ_PREFS.difficulty,
        timer: value.timer === true,
        best: asScores(value.best, QUIZ_ROUNDS),
        mode: mode ?? DEFAULT_QUIZ_PREFS.mode,
        records: {
            survival: asScores(records.survival),
            timeAttack: asScores(records.timeAttack),
            daily: asScores(records.daily, QUIZ_ROUNDS),
        },
        dailyDay: asDay(value.dailyDay),
        capDay: asDay(value.capDay),
        capEarned: asCount(value.capEarned),
    };
}

/**
 * Reads the personal best of a mode and a difficulty.
 *
 * @param prefs - Current preferences
 * @param mode - Game mode
 * @param difficulty - Difficulty id
 * @returns The best number of right answers, 0 when there is none
 */
export function bestFor(prefs: QuizPrefs, mode: QuizModeId, difficulty: QuizDifficultyId): number {
    return mode === "classic" ? prefs.best[difficulty] : prefs.records[mode][difficulty];
}

/**
 * Records a session score as the personal best of a mode and difficulty when it beats the old one.
 *
 * @param prefs - Current preferences
 * @param difficulty - Difficulty that was played
 * @param score - Right answers of the session
 * @param mode - Game mode that was played, classic by default
 * @returns New preferences, the same object when the record stands
 */
export function recordBest(
    prefs: QuizPrefs,
    difficulty: QuizDifficultyId,
    score: number,
    mode: QuizModeId = "classic",
): QuizPrefs {
    if (score <= bestFor(prefs, mode, difficulty)) return prefs;

    if (mode === "classic") return { ...prefs, best: { ...prefs.best, [difficulty]: score } };

    return {
        ...prefs,
        records: { ...prefs.records, [mode]: { ...prefs.records[mode], [difficulty]: score } },
    };
}
