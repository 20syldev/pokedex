import { typeName } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PokemonType } from "@/types/pokemon";

interface TypeBadgeProps {
    type: PokemonType;
    size?: "md" | "lg";
    className?: string;
}

/**
 * Pill showing a Pokemon type, filled with the type color and always carrying its French name.
 *
 * The name is real text, so the type is never conveyed by color alone. Text and fill come from the
 * paired type tokens, checked at 4.5:1 in both themes.
 *
 * @param type - Type id, for example "fire"
 * @param size - "md" (24 px tall, default) or "lg" (32 px tall)
 * @param className - Extra classes
 */
export function TypeBadge({ type, size = "md", className }: TypeBadgeProps) {
    return (
        <span
            data-type={type}
            className={cn(
                "inline-flex items-center justify-center rounded-full bg-type font-bold whitespace-nowrap text-on-type",
                size === "lg" ? "min-h-8 px-4 text-sm" : "min-h-6 px-3 text-xs",
                className,
            )}
        >
            {typeName(type)}
        </span>
    );
}
