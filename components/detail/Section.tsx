import { type ReactNode, useId } from "react";

import { cn } from "@/lib/utils";

interface SectionProps {
    title: ReactNode;
    children: ReactNode;
    className?: string;
}

/**
 * Labelled block of the detail page with a type-colored h2 in sentence case and a hairline.
 *
 * The h2 names the section for assistive technology. It reads its color from the closest
 * data-type ancestor, which is checked for contrast in both themes.
 *
 * @param title - Heading text
 * @param children - Section content
 * @param className - Extra classes for the section
 */
export function Section({ title, children, className }: SectionProps) {
    const id = useId();

    return (
        <section aria-labelledby={id} className={cn("grid gap-3", className)}>
            <h2
                id={id}
                className="flex items-center gap-3 px-1 text-lg font-bold tracking-tight text-type-text after:h-0.5 after:flex-1 after:rounded-full after:bg-border"
            >
                {title}
            </h2>
            {children}
        </section>
    );
}
