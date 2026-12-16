import { type PointerEvent, useCallback, useEffect, useRef } from "react";

import { tearCommits, tearProgress } from "@/lib/opening";

interface Drag {
    pointer: number;
    x: number;
    time: number;
}

/**
 * Tears the strip of a pack under the finger or the mouse, and finishes the tear when asked.
 *
 * The progress is written straight into the "--tear" custom property of the element, so a drag
 * never renders React again. data-side says from which edge the strip peels. A drag released too
 * early springs back, a tap without movement only shakes the pack, and a strip left open by a draw
 * that failed closes again.
 *
 * @param torn - True once the pack is being opened, the strip then finishes on its own
 * @param pending - True while the draw is running, the pack ignores the pointer
 * @param onTear - Called when the drag asks to open, returns false when the pack cannot be opened
 * @returns ref and pointer handlers to spread on the pack element
 */
export function useTear(torn: boolean, pending: boolean, onTear: () => boolean) {
    const ref = useRef<HTMLDivElement>(null);
    const drag = useRef<Drag | null>(null);
    const progress = useRef(0);
    const frame = useRef(0);

    const paint = useCallback((value: number) => {
        progress.current = value;
        ref.current?.style.setProperty("--tear", value.toFixed(3));
    }, []);

    const glide = useCallback(
        (target: number, duration: number) => {
            const from = progress.current;

            let start: number | null = null;

            cancelAnimationFrame(frame.current);

            const step = (now: number) => {
                start ??= now;

                const time = Math.min(1, (now - start) / duration);

                paint(from + (target - from) * (1 - (1 - time) ** 3));

                if (time < 1) frame.current = requestAnimationFrame(step);
            };

            frame.current = requestAnimationFrame(step);
        },
        [paint],
    );

    useEffect(() => {
        if (torn) {
            drag.current = null;
            glide(1, 320);
        } else if (!pending && !drag.current && progress.current >= 1) {
            glide(0, 220);
        }
    }, [torn, pending, glide]);

    useEffect(() => () => cancelAnimationFrame(frame.current), []);

    const release = useCallback(
        (commit: boolean) => {
            drag.current = null;

            if (!commit || !onTear()) glide(0, 220);
        },
        [onTear, glide],
    );

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (torn || pending || event.button !== 0 || !event.isPrimary) return;

        // Stops the browser from starting a text selection or a native drag under the pointer
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        cancelAnimationFrame(frame.current);
        delete event.currentTarget.dataset.wiggle;

        drag.current = { pointer: event.pointerId, x: event.clientX, time: event.timeStamp };
    };

    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const current = drag.current;

        if (!current || current.pointer !== event.pointerId) return;

        const distance = event.clientX - current.x;

        if (Math.abs(distance) < 4 && progress.current === 0) return;

        event.currentTarget.dataset.side = distance < 0 ? "right" : "left";
        paint(tearProgress(distance, event.currentTarget.offsetWidth));

        if (progress.current >= 1) release(true);
    };

    const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
        const current = drag.current;

        if (!current || current.pointer !== event.pointerId) return;

        const distance = Math.abs(event.clientX - current.x);
        const speed = distance / Math.max(1, event.timeStamp - current.time);

        if (distance < 6) event.currentTarget.dataset.wiggle = "";

        release(tearCommits(progress.current, speed));
    };

    const onPointerCancel = () => {
        if (drag.current) release(false);
    };

    return { ref, onPointerDown, onPointerMove, onPointerUp, onPointerCancel };
}
