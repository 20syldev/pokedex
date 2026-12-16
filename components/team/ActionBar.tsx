import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface ActionBarProps {
    label: string;
    children: ReactNode;
    className?: string;
}

/**
 * Primary actions of a page, docked in the thumb zone above the tab bar on phones and tablets.
 *
 * Below 1024 px it is fixed above the tab bar and clears the home indicator, from 1024 px it falls
 * back into the flow of the page. The shell gets more room below 1024 px while a fixed bar is
 * shown (data-bar="fixed", see pb-dock-bar), and the global scroll padding keeps focused elements
 * clear of it (WCAG 2.4.11).
 *
 * @param label - Accessible name of the region, for example "Actions de l'equipe"
 * @param children - Buttons, usually one primary action and one secondary
 * @param className - Extra classes for the inner row
 */
export function ActionBar({ label, children, className }: ActionBarProps) {
    return (
        <section
            aria-label={label}
            data-bar="fixed"
            className="fixed inset-x-0 bottom-dock z-30 border-t-2 bg-card px-safe lg:static lg:z-auto lg:border-0 lg:bg-transparent"
        >
            <div
                className={cn(
                    "mx-auto flex max-w-xl flex-wrap gap-2 p-2 *:grow lg:mx-0 lg:max-w-none lg:p-0 lg:*:grow-0",
                    className,
                )}
            >
                {children}
            </div>
        </section>
    );
}
