import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface StickyBarProps {
    children: ReactNode;
    className?: string;
}

/**
 * Action bar pinned above the bottom tab bar on phones, so the main action stays in the thumb zone.
 *
 * It sticks inside its section, stops above the safe area and the tab bar, and becomes an ordinary
 * block from 1024 px where there is no tab bar. Being sticky and not fixed, it leaves the page
 * height alone and a focused control above it is scrolled clear of it by the global scroll padding.
 *
 * @param children - The buttons, usually one primary action and an optional secondary one
 * @param className - Extra classes
 */
export function StickyBar({ children, className }: StickyBarProps) {
    return (
        <div
            data-bar=""
            className={cn(
                "sticky bottom-dock z-10 -mx-3 grid animate-in gap-2 border-t bg-card px-3 py-3 shadow-card duration-200 fade-in-0 slide-in-from-bottom-4 lg:static lg:mx-0 lg:border-t-0 lg:bg-transparent lg:p-0 lg:shadow-none",
                className,
            )}
        >
            {children}
        </div>
    );
}
