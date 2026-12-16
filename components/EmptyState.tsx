import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useId } from "react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
    icon: LucideIcon;
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    className?: string;
}

/**
 * Friendly block for an empty list, a missing page or an error: icon, h2, explanation and an action.
 *
 * It is a labelled region, so screen readers can jump to it. The icon is decorative. Pass a Button
 * (44 px tall) as the action so the visitor always has a next step.
 *
 * @param icon - Lucide icon component illustrating the situation
 * @param title - Short headline, rendered as an h2
 * @param description - One or two sentences explaining what happened and what to do
 * @param action - Primary action, usually a Button or a link styled as one
 * @param className - Extra classes
 */
export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
    const titleId = useId();

    return (
        <section
            aria-labelledby={titleId}
            className={cn(
                "enter grid justify-items-center gap-3 rounded-3xl border-2 border-dashed bg-card px-5 py-8 text-center",
                className,
            )}
        >
            <span className="pop grid size-14 place-items-center rounded-full bg-secondary text-primary-text">
                <Icon className="size-7" aria-hidden="true" />
            </span>
            <h2 id={titleId} className="text-xl font-bold">
                {title}
            </h2>
            {description ? (
                <p className="max-w-prose text-muted-foreground">{description}</p>
            ) : null}
            {action ? (
                <div className="mt-1 flex flex-wrap justify-center gap-3">{action}</div>
            ) : null}
        </section>
    );
}
