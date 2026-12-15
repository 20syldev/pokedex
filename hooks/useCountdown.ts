import { useEffect, useRef, useState } from "react";

// Refresh period of the countdown, short enough to never skip a displayed second
const TICK_MS = 250;

/**
 * Counts down whole seconds while running and calls back once when it reaches zero.
 *
 * The deadline is a wall clock time, so a throttled background tab cannot slow the count. Changing
 * resetKey restarts the countdown from the full duration, which is how a new question starts a new
 * count. Nothing runs, and no callback fires, while running is false, and the last count is kept so a
 * finished question does not jump back to the full duration.
 *
 * @param seconds - Full duration in seconds
 * @param running - Whether the countdown is active
 * @param resetKey - Any value, a change restarts the count
 * @param onExpire - Called once per start when the time is up
 * @returns The whole seconds left, equal to seconds until the first tick
 */
export function useCountdown(
    seconds: number,
    running: boolean,
    resetKey: unknown,
    onExpire: () => void,
): number {
    const [count, setCount] = useState<{ key: unknown; left: number } | null>(null);
    const expireRef = useRef(onExpire);

    useEffect(() => {
        expireRef.current = onExpire;
    }, [onExpire]);

    useEffect(() => {
        if (!running) return;

        const deadline = Date.now() + seconds * 1000;

        const timer = window.setInterval(() => {
            const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));

            setCount({ key: resetKey, left: remaining });

            if (remaining === 0) {
                window.clearInterval(timer);
                expireRef.current();
            }
        }, TICK_MS);

        return () => window.clearInterval(timer);
    }, [seconds, running, resetKey]);

    return count !== null && Object.is(count.key, resetKey) ? count.left : seconds;
}
