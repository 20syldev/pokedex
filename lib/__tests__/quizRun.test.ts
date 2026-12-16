import { describe, expect, it } from "vitest";

import { DEFAULT_QUIZ_PREFS, PERFECT_BONUS, type QuizModeId, type QuizPrefs } from "../quiz";
import {
    answerValue,
    canPlayRewardedDaily,
    coinSource,
    coinValue,
    ENDLESS_DAILY_COINS,
    endlessCoinsLeft,
    isRunOver,
    livesLeft,
    type QuizRun,
    settleAnswer,
    startRun,
    TIME_ATTACK_SECONDS,
    timeAttackLeft,
} from "../quizRun";

// Day the runs are played
const TODAY = "2026-12-16";

/**
 * Plays answers into a new run.
 *
 * @param prefs - Preferences before the run
 * @param mode - Game mode
 * @param results - One boolean per answer
 * @param timer - Whether the question timer is on, every answer then has 12 s left
 * @param today - Day key
 * @returns The final preferences, run and total coins credited
 */
function play(
    prefs: QuizPrefs,
    mode: QuizModeId,
    results: boolean[],
    timer: boolean = false,
    today: string = TODAY,
): { prefs: QuizPrefs; run: QuizRun; coins: number } {
    let state = startRun(prefs, { mode, difficulty: "all", timer }, today);
    let coins = 0;

    for (const correct of results) {
        const next = settleAnswer(state.prefs, state.run, { correct, secondsLeft: 12 }, today);

        state = next;
        coins += next.coins;
    }

    return { ...state, coins };
}

// Ten right answers in a row
const PERFECT = Array<boolean>(10).fill(true);

describe("coins", () => {
    it("pays speed only when timed", () => {
        expect([15, 10, 9, 5, 4, 0].map(coinValue)).toEqual([3, 3, 2, 2, 1, 1]);
        expect(coinValue(null)).toBe(1);
    });

    it("announces what the next right answer earns", () => {
        const spent = { ...DEFAULT_QUIZ_PREFS, capDay: TODAY, capEarned: ENDLESS_DAILY_COINS };
        const value = (prefs: QuizPrefs, mode: QuizModeId) =>
            answerValue(
                prefs,
                startRun(prefs, { mode, difficulty: "all", timer: true }, TODAY).run,
                12,
                TODAY,
            );

        expect(value(DEFAULT_QUIZ_PREFS, "classic")).toBe(3);
        expect(value(spent, "classic")).toBe(1);
        expect(value(spent, "survival")).toBe(0);
        expect(value(spent, "daily")).toBe(3);
        expect(value({ ...spent, dailyDay: TODAY }, "daily")).toBe(0);
    });

    it("names the earning source of each mode", () => {
        expect((["classic", "survival", "timeAttack", "daily"] as const).map(coinSource)).toEqual([
            "quiz",
            "quiz",
            "quiz",
            "challenge",
        ]);
    });

    it("keeps the classic rewards and the flawless bonus", () => {
        expect(play(DEFAULT_QUIZ_PREFS, "classic", PERFECT).coins).toBe(10 + PERFECT_BONUS);
        expect(play(DEFAULT_QUIZ_PREFS, "classic", PERFECT, true).run.reward).toEqual({
            base: 30,
            bonus: PERFECT_BONUS,
            total: 35,
        });
    });

    it("stops after the last round", () => {
        const { run, coins } = play(DEFAULT_QUIZ_PREFS, "classic", [...PERFECT, true, true]);

        expect(isRunOver(run)).toBe(true);
        expect(run.progress.answered).toBe(10);
        expect(coins).toBe(15);
    });
});

describe("survival", () => {
    it("ends on the third miss", () => {
        const two = play(DEFAULT_QUIZ_PREFS, "survival", [false, true, false]);

        expect(livesLeft(two.run)).toBe(1);
        expect(isRunOver(two.run)).toBe(false);

        const over = play(DEFAULT_QUIZ_PREFS, "survival", [false, false, false, true]);

        expect(isRunOver(over.run)).toBe(true);
        expect(over.coins).toBe(0);
    });

    it("has no length, no bonus, and records as it goes", () => {
        const { prefs, coins } = play(DEFAULT_QUIZ_PREFS, "survival", Array(25).fill(true));

        expect(coins).toBe(25);
        expect(prefs.records.survival.all).toBe(25);
        expect(prefs.best).toEqual(DEFAULT_QUIZ_PREFS.best);
    });
});

describe("time attack", () => {
    it("is always timed and loses time on a wrong answer", () => {
        const { run, coins } = play(DEFAULT_QUIZ_PREFS, "timeAttack", [true, false, false]);

        expect(coins).toBe(3);
        expect(timeAttackLeft(run, 0)).toBe(TIME_ATTACK_SECONDS - 6);
        expect(isRunOver(run, TIME_ATTACK_SECONDS - 7)).toBe(false);
        expect(isRunOver(run, TIME_ATTACK_SECONDS - 6)).toBe(true);
    });
});

describe("endless cap", () => {
    it("is shared by the endless modes and cannot be reset by starting over", () => {
        const first = play(DEFAULT_QUIZ_PREFS, "survival", Array(40).fill(true), true);

        expect(first.coins).toBe(120);
        expect(first.run.capped).toBe(false);

        const second = play(first.prefs, "timeAttack", Array(40).fill(true));

        expect(second.coins).toBe(ENDLESS_DAILY_COINS - 120);
        expect(second.run.capped).toBe(true);
        expect(second.run.reward.total).toBe(ENDLESS_DAILY_COINS - 120);
        expect(second.prefs.records.timeAttack.all).toBe(40);
        expect(play(second.prefs, "survival", [true]).coins).toBe(0);
    });

    it("renews the next day but not by turning the clock back", () => {
        const { prefs } = play(DEFAULT_QUIZ_PREFS, "survival", Array(60).fill(true), true);

        expect(endlessCoinsLeft(prefs, TODAY)).toBe(0);
        expect(endlessCoinsLeft(prefs, "2026-12-15")).toBe(0);
        expect(endlessCoinsLeft(prefs, "2026-12-17")).toBe(ENDLESS_DAILY_COINS);
    });

    it("leaves the untimed classic mode alone", () => {
        const { prefs } = play(DEFAULT_QUIZ_PREFS, "survival", Array(60).fill(true), true);

        expect(play(prefs, "classic", PERFECT).coins).toBe(15);
    });

    it("also limits what the timer adds to classic, never below the untimed pay", () => {
        let prefs = DEFAULT_QUIZ_PREFS;
        let total = 0;

        for (let session = 0; session < 20; session += 1) {
            const result = play(prefs, "classic", PERFECT, true);

            prefs = result.prefs;
            total += result.coins;
        }

        expect(total).toBe(20 * (10 + PERFECT_BONUS) + ENDLESS_DAILY_COINS);
        expect(endlessCoinsLeft(prefs, TODAY)).toBe(0);
        expect(play(prefs, "classic", PERFECT, true).run.capped).toBe(true);
        expect(play(prefs, "survival", [true]).coins).toBe(0);
        expect(play(prefs, "daily", PERFECT, true).coins).toBe(35);
    });
});

describe("daily challenge", () => {
    it("pays once a day, even when the first attempt is abandoned", () => {
        const left = play(DEFAULT_QUIZ_PREFS, "daily", [true]);

        expect(left.run.difficulty).toBe("gen3");
        expect(canPlayRewardedDaily(left.prefs, TODAY)).toBe(false);

        const replay = play(left.prefs, "daily", PERFECT);

        expect(replay.run.rewarded).toBe(false);
        expect(replay.coins).toBe(0);
        expect(replay.prefs.records.daily.gen3).toBe(0);
        expect(canPlayRewardedDaily(replay.prefs, "2026-12-15")).toBe(false);
        expect(canPlayRewardedDaily(replay.prefs, "2026-12-17")).toBe(true);
    });

    it("pays the bonus and records the score of the rewarded attempt", () => {
        const { prefs, coins } = play(DEFAULT_QUIZ_PREFS, "daily", PERFECT, true);

        expect(coins).toBe(35);
        expect(prefs.records.daily.gen3).toBe(10);
        expect(prefs.difficulty).toBe(DEFAULT_QUIZ_PREFS.difficulty);
    });
});
