import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { PokemonType } from "@/types/pokemon";

interface ChoiceChipProps {
    kind: "checkbox" | "radio";
    name: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    type?: PokemonType;
    children: ReactNode;
    className?: string;
}

/**
 * Pill that wraps a real checkbox or radio input, so it is a native control with a 44 px target.
 *
 * The input stays in the accessibility tree (visually hidden), the selected state shows as a check
 * icon, a thicker border and an inverted fill, never as color alone. With a type the selected fill
 * is the type color and an unselected chip carries a small dot of that color next to its name.
 *
 * @param kind - "checkbox" for multiple choices, "radio" for a single choice in the group of the same name
 * @param name - Input name, shared by the radios of one group
 * @param checked - Selected state
 * @param onChange - Called with the new checked state
 * @param type - Pokemon type that colors the chip
 * @param children - Visible label, it is also the accessible name
 * @param className - Extra classes for the label element
 */
export function ChoiceChip({
    kind,
    name,
    checked,
    onChange,
    type,
    children,
    className,
}: ChoiceChipProps) {
    return (
        <label data-type={type} className={cn("relative inline-flex", className)}>
            <input
                type={kind}
                name={name}
                checked={checked}
                onChange={(event) => onChange(event.target.checked)}
                className="peer sr-only"
            />
            <span
                className={cn(
                    "press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-input bg-card px-4 text-sm font-semibold transition-[color,background-color,border-color,translate,scale] select-none hover:border-foreground hover:bg-secondary active:bg-secondary-press",
                    "peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background",
                    "peer-checked:hover:border-primary-text peer-checked:hover:bg-foreground peer-checked:active:bg-foreground",
                    type &&
                        "peer-checked:border-foreground peer-checked:bg-type peer-checked:text-on-type peer-checked:hover:bg-type peer-checked:active:bg-type",
                    "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                    "[&>svg]:hidden peer-checked:[&>i]:hidden peer-checked:[&>svg]:block peer-checked:[&>svg]:pop",
                )}
            >
                <Check className="size-4" aria-hidden="true" />
                {type ? (
                    <i
                        aria-hidden="true"
                        className="size-3 shrink-0 rounded-full bg-type ring-1 ring-foreground/40"
                    />
                ) : null}
                {children}
            </span>
        </label>
    );
}
