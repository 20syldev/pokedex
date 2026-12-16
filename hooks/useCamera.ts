import {
    type MouseEvent,
    type PointerEvent,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { centerOn, clampCamera, markOffset, type Point, type Size, type View } from "@/lib/camera";

interface Drag {
    pointer: number;
    start: Point;
    origin: Point;
    last: Point;
    time: number;
    speed: Point;
    moving: boolean;
}

// Travel after which a press becomes a drag and no longer a click, in pixels
const DRAG_SLOP = 8;

// Share of the speed kept at every frame of the glide that follows a swipe
const FRICTION = 0.92;

/**
 * Moves a view over a larger world with drag, swipe and glide, and from code.
 *
 * The position is written straight to the translate of the world element and of the mark of the
 * view on the plan, so a drag moves them without a React render and without restyling what they
 * hold, and view is only updated once the movement settles. A move from code sets data-glide on the
 * root for a CSS transition. A press that travelled counts as a drag, its click is swallowed.
 *
 * @param world - Size of the world
 * @param start - Point in the middle of the view when it opens
 * @param still - True when motion is reduced, a swipe then stops with the finger
 * @returns rootRef for the element carrying data-glide, viewportRef and handlers for the draggable window, worldRef and markRef for the two elements that move, view (null before the first measure), showAt(point) centering it and panBy(x, y)
 */
export function useCamera(world: Size, start: Point, still: boolean) {
    const rootRef = useRef<HTMLDivElement>(null);
    const viewportRef = useRef<HTMLDivElement>(null);
    const worldRef = useRef<HTMLDivElement>(null);
    const markRef = useRef<HTMLSpanElement>(null);
    const camera = useRef<Point | null>(null);
    const box = useRef<Size>({ width: 0, height: 0 });
    const drag = useRef<Drag | null>(null);
    const frame = useRef(0);
    const swallow = useRef(false);
    const [view, setView] = useState<View | null>(null);

    const apply = useCallback(
        (next: Point, glide = false) => {
            const root = rootRef.current;

            if (!root) return;

            const position = clampCamera(next, box.current, world);

            camera.current = position;
            root.toggleAttribute("data-glide", glide);
            if (worldRef.current) {
                worldRef.current.style.translate = `${-position.x}px ${-position.y}px`;
            }

            if (markRef.current) {
                markRef.current.style.translate = markOffset(position, box.current, world);
            }
        },
        [world],
    );

    const settle = useCallback(() => {
        if (camera.current) setView({ ...camera.current, ...box.current });
    }, []);

    const stop = useCallback(() => {
        window.cancelAnimationFrame(frame.current);
        frame.current = 0;
    }, []);

    const showAt = useCallback(
        (point: Point) => {
            stop();
            apply(centerOn(point, box.current, world), true);
            settle();
        },
        [world, apply, settle, stop],
    );

    const panBy = useCallback(
        (x: number, y: number) => {
            if (!camera.current) return;

            stop();
            apply({ x: camera.current.x + x, y: camera.current.y + y }, true);
            settle();
        },
        [apply, settle, stop],
    );

    useEffect(() => {
        const viewport = viewportRef.current;

        if (!viewport) return;

        const observer = new ResizeObserver(() => {
            const middle = camera.current
                ? {
                      x: camera.current.x + box.current.width / 2,
                      y: camera.current.y + box.current.height / 2,
                  }
                : start;

            box.current = { width: viewport.clientWidth, height: viewport.clientHeight };
            apply(centerOn(middle, box.current, world));
            settle();
        });

        observer.observe(viewport);

        return () => {
            observer.disconnect();
            stop();
        };
    }, [world, start, apply, settle, stop]);

    const onPointerDown = useCallback(
        (event: PointerEvent) => {
            if (!camera.current || !event.isPrimary || event.button !== 0) return;

            stop();
            swallow.current = false;
            rootRef.current?.removeAttribute("data-glide");

            const point = { x: event.clientX, y: event.clientY };

            drag.current = {
                pointer: event.pointerId,
                start: point,
                origin: camera.current,
                last: point,
                time: event.timeStamp,
                speed: { x: 0, y: 0 },
                moving: false,
            };
        },
        [stop],
    );

    const onPointerMove = useCallback(
        (event: PointerEvent) => {
            const state = drag.current;

            if (!state || state.pointer !== event.pointerId) return;

            const dx = event.clientX - state.start.x;
            const dy = event.clientY - state.start.y;

            if (!state.moving) {
                if (Math.hypot(dx, dy) < DRAG_SLOP) return;

                state.moving = true;
                swallow.current = true;
                viewportRef.current?.setPointerCapture(event.pointerId);
            }

            const elapsed = Math.max(1, event.timeStamp - state.time);

            state.speed = {
                x: ((state.last.x - event.clientX) / elapsed) * 16,
                y: ((state.last.y - event.clientY) / elapsed) * 16,
            };
            state.last = { x: event.clientX, y: event.clientY };
            state.time = event.timeStamp;
            apply({ x: state.origin.x - dx, y: state.origin.y - dy });
        },
        [apply],
    );

    const onPointerUp = useCallback(
        (event: PointerEvent) => {
            const state = drag.current;

            if (!state || state.pointer !== event.pointerId) return;

            drag.current = null;

            if (!state.moving) return;

            let { x, y } = state.speed;

            // A finger that rested before lifting has no swipe left
            if (still || event.timeStamp - state.time > 80) x = y = 0;

            // Slows down frame after frame, then tells React where the view ended
            const glide = () => {
                x *= FRICTION;
                y *= FRICTION;

                if (!camera.current || Math.hypot(x, y) < 0.6) {
                    settle();

                    return;
                }

                apply({ x: camera.current.x + x, y: camera.current.y + y });
                frame.current = window.requestAnimationFrame(glide);
            };

            glide();
        },
        [still, apply, settle],
    );

    const onClickCapture = useCallback((event: MouseEvent) => {
        if (!swallow.current || event.detail === 0) return;

        swallow.current = false;
        event.preventDefault();
        event.stopPropagation();
    }, []);

    const handlers = useMemo(
        () => ({
            onPointerDown,
            onPointerMove,
            onPointerUp,
            onPointerCancel: onPointerUp,
            onClickCapture,
        }),
        [onPointerDown, onPointerMove, onPointerUp, onClickCapture],
    );

    return { rootRef, viewportRef, worldRef, markRef, handlers, view, showAt, panBy };
}
