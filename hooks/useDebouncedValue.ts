import { useEffect, useState } from "react";

/**
 * Delays a changing value until it has stopped changing, for example to announce results after typing.
 *
 * @param value - Latest value
 * @param delay - Quiet time in milliseconds before the new value is returned
 * @returns The value as it was at least delay milliseconds ago, the first value on the first render
 */
export function useDebouncedValue<T>(value: T, delay: number): T {
    const [debounced, setDebounced] = useState(value);

    useEffect(() => {
        const timer = window.setTimeout(() => setDebounced(value), delay);

        return () => window.clearTimeout(timer);
    }, [value, delay]);

    return debounced;
}
