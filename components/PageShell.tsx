import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PageShellProps {
    title: ReactNode;
    subtitle?: ReactNode;
    actions?: ReactNode;
    hideTitle?: boolean;
    children: ReactNode;
    className?: string;
}

/**
 * Screen of the Dex for one page: the main landmark, the single h1 and the content below it.
 *
 * Every page renders exactly one PageShell, so there is one main landmark with the id targeted by
 * the skip link, and one h1. Use h2 for the sections inside. The main element can take focus from
 * the skip link. Padding for the fixed bottom bar is handled by DexShell, and scroll-padding in
 * globals.css keeps focused fields clear of the bars.
 *
 * @param title - Page title, rendered as the h1
 * @param subtitle - Short line under the title
 * @param actions - Controls aligned with the title, they wrap below it on narrow screens
 * @param hideTitle - Keeps the h1 for assistive technology only, for pages that draw the title themselves (the detail hero)
 * @param children - Page content
 * @param className - Extra classes for the screen, for example to change its padding
 */
export function PageShell({
    title,
    subtitle,
    actions,
    hideTitle = false,
    children,
    className,
}: PageShellProps) {
    return (
        <main
            id="main"
            tabIndex={-1}
            className={cn(
                "dex-screen grid grow content-start gap-5 p-3 pt-5 pb-6 outline-none max-[18rem]:px-1.5 lg:px-7 lg:pt-7",
                className,
            )}
        >
            {hideTitle ? (
                <h1 className="sr-only">{title}</h1>
            ) : (
                <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 px-1">
                    <div className="min-w-0">
                        <h1 className="text-3xl leading-tight font-extrabold tracking-tight max-[14rem]:text-xl lg:text-4xl">
                            {title}
                        </h1>
                        {subtitle ? (
                            <p className="mt-1 text-sm font-medium text-muted-foreground">
                                {subtitle}
                            </p>
                        ) : null}
                    </div>
                    {actions}
                </div>
            )}
            {children}
        </main>
    );
}
