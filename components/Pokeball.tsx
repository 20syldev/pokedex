import { cn } from "@/lib/utils";

interface PokeballProps {
    className?: string;
}

/**
 * Decorative Poke Ball mark, the same drawing as the favicon, colored by the theme tokens.
 *
 * It is always hidden from assistive technology: put the meaning in the surrounding text.
 *
 * @param className - Size and extra classes, for example size-10
 */
export function Pokeball({ className }: PokeballProps) {
    return (
        <svg
            viewBox="0 0 32 32"
            aria-hidden="true"
            focusable="false"
            className={cn("shrink-0", className)}
        >
            <circle cx="16" cy="16" r="14" className="fill-white" />
            <path d="M2 16a14 14 0 0 1 28 0Z" className="fill-primary" />
            <circle cx="16" cy="16" r="14" className="fill-none stroke-ink" strokeWidth="3" />
            <path d="M2 16h28" className="stroke-ink" strokeWidth="3" />
            <circle cx="16" cy="16" r="5" className="fill-white stroke-ink" strokeWidth="3" />
        </svg>
    );
}
