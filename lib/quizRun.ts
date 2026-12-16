import {
    EMPTY_PROGRESS,
    isPerfect,
    PERFECT_BONUS,
    QUIZ_ROUNDS,
    type QuizDifficultyId,
    type QuizModeId,
    type QuizPrefs,
    type QuizProgress,
    type QuizReward,
    recordAnswer,
    recordBest,
} from "./quiz";
import { DAILY_DIFFICULTY } from "./quizQuestions";

export interface QuizRunOptions {
    mode: QuizModeId;
    difficulty: QuizDifficultyId;
    timer: boolean;
}

export interface QuizRun extends QuizRunOptions {
    rewarded: boolean;
    progress: QuizProgress;
    reward: QuizReward;
    capped: boolean;
}

export type CoinSource = "quiz" | "challenge";

export interface SettledAnswer {
    prefs: QuizPrefs;
    run: QuizRun;
    coins: number;
}

// Wrong answers or timeouts that end a survival run
export const QUIZ_LIVES = 3;

// Length of a time attack run
export const TIME_ATTACK_SECONDS = 60;

// Seconds a wrong answer removes from a time attack, so tapping at random does not pay
export const TIME_ATTACK_PENALTY = 3;

// Most coins a day from the endless modes and the classic speed bonus, one booster and a half
export const ENDLESS_DAILY_COINS = 150;

/**
 * Tells whether a mode has no fixed number of questions.
 *
 * @param mode - Game mode
 * @returns True for survival and time attack
 */
export function isEndless(mode: QuizModeId): boolean {
    return mode === "survival" || mode === "timeAttack";
}

/**
 * Values a right answer from the time left on the question timer.
 *
 * @param secondsLeft - Seconds left out of QUIZ_SECONDS, null when there is no timer
 * @returns 3 coins with 10 s or more, 2 with 5 s or more, otherwise 1, and 1 without a timer
 */
export function coinValue(secondsLeft: number | null): number {
    if (secondsLeft === null) return 1;
    if (secondsLeft >= 10) return 3;

    return secondsLeft >= 5 ? 2 : 1;
}

/**
 * Tells whether today's daily challenge still pays.
 *
 * Comparing keys as text keeps turning the device clock back from granting a second attempt.
 *
 * @param prefs - Current preferences
 * @param today - Day key of today, see localDateKey
 * @returns True when no rewarded attempt was started today or later
 */
export function canPlayRewardedDaily(prefs: QuizPrefs, today: string): boolean {
    return today > prefs.dailyDay;
}

/**
 * Tells how many coins the endless modes and the classic speed bonus can still pay today.
 *
 * @param prefs - Current preferences
 * @param today - Day key of today
 * @returns From 0 to ENDLESS_DAILY_COINS
 */
export function endlessCoinsLeft(prefs: QuizPrefs, today: string): number {
    const earned = today > prefs.capDay ? 0 : prefs.capEarned;

    return Math.max(0, ENDLESS_DAILY_COINS - earned);
}

/**
 * Names the earning source of a mode, as the server back end knows it.
 *
 * @param mode - Game mode
 * @returns "challenge" for the daily challenge, claimed once a day, "quiz" for every other mode
 */
export function coinSource(mode: QuizModeId): CoinSource {
    return mode === "daily" ? "challenge" : "quiz";
}

/**
 * Tells what a right answer earns right now, the daily limit included and the bonus left out.
 *
 * Classic always pays one coin, only what the question timer adds on top counts against the limit.
 * The endless modes are limited as a whole, the daily challenge is not since it pays once a day.
 *
 * @param prefs - Current preferences
 * @param run - Current run
 * @param secondsLeft - Seconds left on the question timer, ignored when the run is not timed
 * @param today - Day key of today
 * @returns The coins, 0 for a replay of the daily challenge or a spent daily limit
 */
export function answerValue(
    prefs: QuizPrefs,
    run: QuizRun,
    secondsLeft: number,
    today: string,
): number {
    if (!run.rewarded) return 0;

    const value = coinValue(run.timer ? secondsLeft : null);
    const room = endlessCoinsLeft(prefs, today);

    if (isEndless(run.mode)) return Math.min(value, room);
    if (run.mode === "classic") return 1 + Math.min(value - 1, room);

    return value;
}

/**
 * Opens a run. The rewarded attempt of the daily challenge is spent here, not at the end, so
 * leaving after having seen the answers does not give it back.
 *
 * @param prefs - Current preferences
 * @param options - Mode, difficulty and question timer, the daily challenge forces its difficulty and a time attack is always timed
 * @param today - Day key of today
 * @returns The preferences to save and the new run
 */
export function startRun(
    prefs: QuizPrefs,
    options: QuizRunOptions,
    today: string,
): { prefs: QuizPrefs; run: QuizRun } {
    const { mode } = options;
    const daily = mode === "daily";
    const rewarded = !daily || canPlayRewardedDaily(prefs, today);

    return {
        prefs: daily && rewarded ? { ...prefs, dailyDay: today } : prefs,
        run: {
            mode,
            difficulty: daily ? DAILY_DIFFICULTY : options.difficulty,
            timer: mode === "timeAttack" || options.timer,
            rewarded,
            progress: EMPTY_PROGRESS,
            reward: { base: 0, bonus: 0, total: 0 },
            capped: false,
        },
    };
}

/**
 * Counts the lives left in a survival run.
 *
 * @param run - Current run
 * @returns From 0 to QUIZ_LIVES
 */
export function livesLeft(run: QuizRun): number {
    return Math.max(0, QUIZ_LIVES - (run.progress.answered - run.progress.correct));
}

/**
 * Computes the clock of a time attack, penalties of the wrong answers included.
 *
 * @param run - Current run
 * @param elapsed - Seconds since the run started, feedback pauses left out by the caller
 * @returns The seconds left, never below 0
 */
export function timeAttackLeft(run: QuizRun, elapsed: number): number {
    const wrong = run.progress.answered - run.progress.correct;

    return Math.max(0, TIME_ATTACK_SECONDS - elapsed - wrong * TIME_ATTACK_PENALTY);
}

/**
 * Tells whether a run accepts no more answers.
 *
 * @param run - Current run
 * @param elapsed - Seconds since the run started, only read by the time attack
 * @returns True when the rounds, the lives or the time are used up
 */
export function isRunOver(run: QuizRun, elapsed: number = 0): boolean {
    if (run.mode === "survival") return livesLeft(run) === 0;
    if (run.mode === "timeAttack") return timeAttackLeft(run, elapsed) === 0;

    return run.progress.answered >= QUIZ_ROUNDS;
}

/**
 * Folds one answer into a run: progress, coins to credit and records.
 *
 * Classic and daily pay the flawless bonus on their last answer and record their score then. The
 * endless modes have no bonus, record as they go and stop paying at ENDLESS_DAILY_COINS a day.
 * Classic always pays one coin per right answer, what the question timer adds on top counts against
 * that same daily total. A replay of the daily challenge pays nothing and records nothing. An answer
 * given to a run that is already over changes nothing.
 *
 * @param prefs - Current preferences
 * @param run - Run before the answer
 * @param answer - Whether it was right, and the seconds left on the question timer when timed
 * @param today - Day key of today
 * @returns The preferences to save, the new run and the coins to add to the collection
 */
export function settleAnswer(
    prefs: QuizPrefs,
    run: QuizRun,
    answer: { correct: boolean; secondsLeft?: number },
    today: string,
): SettledAnswer {
    if (isRunOver(run)) return { prefs, run, coins: 0 };

    const progress = recordAnswer(run.progress, answer.correct);
    const endless = isEndless(run.mode);
    const last = !endless && progress.answered === QUIZ_ROUNDS;
    const secondsLeft = answer.secondsLeft ?? 0;
    const paying = run.rewarded && answer.correct;
    const base = paying ? answerValue(prefs, run, secondsLeft, today) : 0;
    const full = paying ? coinValue(run.timer ? secondsLeft : null) : 0;
    const flawless = run.rewarded && last && isPerfect(progress.correct, QUIZ_ROUNDS);
    const bonus = flawless ? PERFECT_BONUS : 0;

    // Coins that replaying could farm: all of an endless answer, only the speed extra in classic
    const speed = run.mode === "classic" ? Math.max(0, base - 1) : 0;
    const limited = endless ? base : speed;
    let next = prefs;

    if (limited > 0) {
        next = {
            ...next,
            capDay: today > next.capDay ? today : next.capDay,
            capEarned: ENDLESS_DAILY_COINS - endlessCoinsLeft(prefs, today) + limited,
        };
    }

    if (run.rewarded && (endless || last)) {
        next = recordBest(next, run.difficulty, progress.correct, run.mode);
    }

    const coins = base + bonus;

    return {
        prefs: next,
        coins,
        run: {
            ...run,
            progress,
            reward: {
                base: run.reward.base + base,
                bonus: run.reward.bonus + bonus,
                total: run.reward.total + coins,
            },
            capped: run.capped || base < full,
        },
    };
}
