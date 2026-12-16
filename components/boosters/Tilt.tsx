"use client";

import type { PointerEvent, ReactNode } from "react";

import { tiltOf } from "@/lib/opening";
import { cn } from "@/lib/utils";

interface TiltProps {
    enabled: boolean;
    className?: string;
    children: ReactNode;
}

/**
 * Leans its card towards the mouse or the finger, so the holographic shine moves over it.
 *
 * The two factors are written as custom properties, without rendering React again. It is a purely
 * visual extra: nothing needs it, and it is off when motion is reduced.
 *
 * @param enabled - Whether this card reacts to the pointer
 * @param className - Extra classes of the wrapper
 * @param children - The card
 */
export function Tilt({ enabled, className, children }: TiltProps) {
    const lean = (event: PointerEvent<HTMLDivElement>) => {
        const node = event.currentTarget;
        const box = node.getBoundingClientRect();
        const tilt = tiltOf(
            event.clientX - box.left,
            event.clientY - box.top,
            box.width,
            box.height,
        );

        node.style.setProperty("--tx", tilt.x.toFixed(3));
        node.style.setProperty("--ty", tilt.y.toFixed(3));
        node.style.setProperty("--glare", "1");
        node.dataset.tilting = "";
    };

    const rest = (event: PointerEvent<HTMLDivElement>) => {
        const node = event.currentTarget;

        node.style.removeProperty("--tx");
        node.style.removeProperty("--ty");
        node.style.removeProperty("--glare");
        delete node.dataset.tilting;
    };

    return (
        <div
            className={cn(enabled && "holo-tilt", className)}
            onPointerMove={enabled ? lean : undefined}
            onPointerLeave={rest}
            onPointerUp={rest}
            onPointerCancel={rest}
        >
            {children}
        </div>
    );
}
