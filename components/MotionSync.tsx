"use client";

import { useEffect } from "react";

import { useSettings } from "@/hooks/useSettings";

/**
 * Mirrors the motion setting on the html element as data-motion, so the global CSS can honour a
 * manual choice on top of the prefers-reduced-motion media query. Renders nothing.
 */
export function MotionSync() {
    const { reducedMotion } = useSettings();

    useEffect(() => {
        const root = document.documentElement;

        if (reducedMotion === "system") delete root.dataset.motion;
        else root.dataset.motion = reducedMotion;
    }, [reducedMotion]);

    return null;
}
