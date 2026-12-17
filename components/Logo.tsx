import { cn } from "@/lib/utils";

interface LogoProps {
    className?: string;
}

// Bookmark P in a 64 unit square, shifted right of its bounding box so the weight of the leg looks centred in a round badge
export const LOGO_PATH =
    "M13.5 4H35.5C47.5 4 55.5 12 55.5 24S47.5 44 35.5 44H29.5V60L21.5 52L13.5 60ZM29.5 16V32H35.5C40.5 32 43.5 29 43.5 24S40.5 16 35.5 16Z";

/**
 * Decorative mark of the site: a P whose leg ends in a bookmark ribbon, filled with the primary token.
 *
 * It is always hidden from assistive technology: put the meaning in the surrounding text. The
 * drawing is the favicon one, moved right by 2.5 units because the ribbon makes the left side heavier
 * inside a frame.
 *
 * @param className - Size and extra classes, for example size-10
 */
export function Logo({ className }: LogoProps) {
    return (
        <svg
            viewBox="0 0 64 64"
            aria-hidden="true"
            focusable="false"
            className={cn("shrink-0", className)}
        >
            <path d={LOGO_PATH} fillRule="nonzero" className="fill-primary" />
        </svg>
    );
}
