import { useEffect, useRef, useState } from "react";

// Refresh period of the clock, short enough to never skip a displayed second
const TICK_MS = 200;

/**
 * Adds up the time spent while running, so a clock can be paused and resumed.
 *
 * It reads wall clock times, so a throttled background tab cannot slow it. A change of resetKey
 * starts again from zero, and nothing ticks once the limit is reached.
 *
 * @param running - Whether the time counts
 * @param resetKey - Any value, a change empties the clock
 * @param limit - Seconds after which the clock stops
 * @returns The seconds counted so far, with their fraction
 */
export function useElapsed(running: boolean, resetKey: unknown, limit: number): number {
    const [count, setCount] = useState<{ key: unknown; ms: number } | null>(null);
    const bankRef = useRef<{ key: unknown; ms: number }>({ key: resetKey, ms: 0 });

    useEffect(() => {
        if (!running) return;

        if (!Object.is(bankRef.current.key, resetKey)) bankRef.current = { key: resetKey, ms: 0 };

        const bank = bankRef.current;
        const before = bank.ms;
        const start = Date.now();

        const timer = window.setInterval(() => {
            bank.ms = before + Date.now() - start;
            setCount({ key: resetKey, ms: bank.ms });

            if (bank.ms >= limit * 1000) window.clearInterval(timer);
        }, TICK_MS);

        return () => {
            window.clearInterval(timer);
            bank.ms = before + Date.now() - start;
        };
    }, [running, resetKey, limit]);

    return count !== null && Object.is(count.key, resetKey) ? count.ms / 1000 : 0;
}
