"use client";

import { TypeIcon } from "@/components/TypeIcon";
import { useI18n } from "@/hooks/useI18n";
import { typeName } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PokemonType } from "@/types/pokemon";

interface TypeBadgeProps {
    type: PokemonType;
    size?: "md" | "lg";
    className?: string;
}

/**
 * Pill showing a Pokemon type: its icon and its name in the language on screen on the type color.
 *
 * The name is real text, so the type is never conveyed by color or by the icon alone. Text and fill
 * come from the paired type tokens, checked at 4.5:1 in both themes.
 *
 * @param type - Type id, for example "fire"
 * @param size - "md" (24 px tall, default) or "lg" (32 px tall)
 * @param className - Extra classes
 */
export function TypeBadge({ type, size = "md", className }: TypeBadgeProps) {
    const i18n = useI18n();
    return (
        <span
            data-type={type}
            className={cn(
                "inline-flex items-center justify-center gap-1 rounded-full bg-type font-bold whitespace-nowrap text-on-type",
                size === "lg" ? "min-h-8 pr-3.5 pl-1 text-sm" : "min-h-6 pr-2.5 pl-0.5 text-xs",
                className,
            )}
        >
            <TypeIcon type={type} className={size === "lg" ? "size-6 [&>svg]:size-4" : undefined} />
            {typeName(type, i18n)}
        </span>
    );
}
