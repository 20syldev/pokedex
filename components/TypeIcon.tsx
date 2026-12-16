import {
    Bug,
    Circle,
    createLucideIcon,
    Droplet,
    Eye,
    Feather,
    Flame,
    Gem,
    Ghost,
    HandFist,
    Leaf,
    type LucideIcon,
    Moon,
    Mountain,
    Shield,
    Skull,
    Snowflake,
    Sparkles,
    Zap,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { PokemonType } from "@/types/pokemon";

interface TypeIconProps {
    type: PokemonType;
    className?: string;
}

// Dragon head drawn for this project, Lucide has none
const DragonHead = createLucideIcon("dragon-head", [
    ["path", { d: "M4 4l5 3h6l5-3-1 7-3 4-4 5-4-5-3-4z", key: "head" }],
    ["path", { d: "M9.5 11.5l1 .8M14.5 11.5l-1 .8", key: "eyes" }],
]);

// Symbol of each type
const TYPE_ICONS: Record<PokemonType, LucideIcon> = {
    normal: Circle,
    fire: Flame,
    water: Droplet,
    grass: Leaf,
    electric: Zap,
    ice: Snowflake,
    fighting: HandFist,
    poison: Skull,
    ground: Mountain,
    flying: Feather,
    psychic: Eye,
    bug: Bug,
    rock: Gem,
    ghost: Ghost,
    dragon: DragonHead,
    dark: Moon,
    steel: Shield,
    fairy: Sparkles,
};

// Light discs, their symbol is drawn dark
const LIGHT_DISCS: ReadonlySet<PokemonType> = new Set([
    "electric",
    "ice",
    "ground",
    "steel",
    "fairy",
]);

/**
 * Disc in the type color with the symbol of the type, always next to the written type name.
 *
 * It is decorative, so hidden from assistive technology. The ring separates it from a fill of the
 * same color, and keeps the disc visible when forced colors drop the background.
 *
 * @param type - Type id, for example "fire"
 * @param className - Extra classes, for example another size
 * @returns The icon, 20 px wide by default
 */
export function TypeIcon({ type, className }: TypeIconProps) {
    const Icon = TYPE_ICONS[type];

    return (
        <span
            data-type={type}
            aria-hidden="true"
            className={cn(
                "inline-grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] border-white bg-type",
                LIGHT_DISCS.has(type) ? "text-ink" : "text-white",
                className,
            )}
        >
            <Icon className="size-3" strokeWidth={2.4} />
        </span>
    );
}
