import type { ReactNode } from "react";

interface ShortTextProps {
    full: ReactNode;
    short: ReactNode;
    largeOnly?: boolean;
}

/**
 * Label with a shorter form below 400 px, the full one staying the accessible name.
 *
 * With largeOnly the limit is 18 rem, which only a phone with large text goes below, for a label
 * that fits at the normal text size.
 *
 * @param full - Label shown from the limit, read by assistive technology at every width
 * @param short - Label shown below the limit, a part of the full one (WCAG 2.5.3)
 * @param largeOnly - Shortens below 18 rem instead of 400 px
 * @returns Both spans, only one of them visible
 */
export function ShortText({ full, short, largeOnly }: ShortTextProps) {
    return (
        <>
            <span className={largeOnly ? "max-[18rem]:sr-only" : "max-[25rem]:sr-only"}>
                {full}
            </span>
            <span
                aria-hidden="true"
                className={largeOnly ? "min-[18rem]:hidden" : "min-[25rem]:hidden"}
            >
                {short}
            </span>
        </>
    );
}
