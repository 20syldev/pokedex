import type { PokemonType } from "@/types/pokemon";

export type Multiplier = 0 | 0.25 | 0.5 | 1 | 2 | 4;

export type EffectivenessGroups = Record<Multiplier, PokemonType[]>;

export interface TeamDefenseRow {
    type: PokemonType;
    weak: number;
    resist: number;
    immune: number;
    neutral: number;
}

type SingleMultiplier = 0 | 0.5 | 1 | 2;

// All 18 types in canonical order, the order used by every list in the UI
export const POKEMON_TYPES: readonly PokemonType[] = [
    "normal",
    "fire",
    "water",
    "electric",
    "grass",
    "ice",
    "fighting",
    "poison",
    "ground",
    "flying",
    "psychic",
    "bug",
    "rock",
    "ghost",
    "dragon",
    "dark",
    "steel",
    "fairy",
];

// Multipliers of the generation 6+ chart, attacker -> defender, neutral (x1) entries omitted
const EFFECTIVENESS: Record<PokemonType, Partial<Record<PokemonType, 0 | 0.5 | 2>>> = {
    normal: { rock: 0.5, ghost: 0, steel: 0.5 },
    fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
    water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
    electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
    grass: {
        fire: 0.5,
        water: 2,
        grass: 0.5,
        poison: 0.5,
        ground: 2,
        flying: 0.5,
        bug: 0.5,
        rock: 2,
        dragon: 0.5,
        steel: 0.5,
    },
    ice: { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
    fighting: {
        normal: 2,
        ice: 2,
        poison: 0.5,
        flying: 0.5,
        psychic: 0.5,
        bug: 0.5,
        rock: 2,
        ghost: 0,
        dark: 2,
        steel: 2,
        fairy: 0.5,
    },
    poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
    ground: { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
    flying: { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
    psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
    bug: {
        fire: 0.5,
        grass: 2,
        fighting: 0.5,
        poison: 0.5,
        flying: 0.5,
        psychic: 2,
        ghost: 0.5,
        dark: 2,
        steel: 0.5,
        fairy: 0.5,
    },
    rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
    ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
    dragon: { dragon: 2, steel: 0.5, fairy: 0 },
    dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
    steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
    fairy: { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
};

// Display order of the groups, from the worst weakness to full immunity
export const MULTIPLIER_ORDER: readonly Multiplier[] = [4, 2, 1, 0.5, 0.25, 0];

/**
 * Creates an empty set of groups, one empty list per multiplier.
 *
 * @returns Groups keyed by 4, 2, 1, 0.5, 0.25 and 0
 */
export function emptyGroups(): EffectivenessGroups {
    return { 4: [], 2: [], 1: [], 0.5: [], 0.25: [], 0: [] };
}

/**
 * Looks up how one attacking type fares against one defending type.
 *
 * @param attack - Type of the move
 * @param defend - Single type of the defender
 * @returns 0 for no effect, 0.5 for not very effective, 2 for super effective, otherwise 1
 */
export function typeEffectiveness(attack: PokemonType, defend: PokemonType): SingleMultiplier {
    return EFFECTIVENESS[attack][defend] ?? 1;
}

/**
 * Computes the damage multiplier of an attacking type against a defender with one or two types.
 *
 * Multipliers of each defending type are multiplied, so a double weakness gives 4 and an immunity
 * always gives 0.
 *
 * @param attackType - Type of the move
 * @param defenderTypes - Types of the defender, an empty list gives 1
 * @returns The combined multiplier
 */
export function multiplier(
    attackType: PokemonType,
    defenderTypes: readonly PokemonType[],
): Multiplier {
    let total = 1;

    for (const defend of defenderTypes) total *= typeEffectiveness(attackType, defend);

    return total as Multiplier;
}

/**
 * Computes the defensive profile of a Pokemon: the multiplier of every attacking type.
 *
 * @param types - Types of the defender
 * @returns A multiplier for each of the 18 attacking types
 */
export function defensiveProfile(types: readonly PokemonType[]): Record<PokemonType, Multiplier> {
    const profile = {} as Record<PokemonType, Multiplier>;

    for (const attack of POKEMON_TYPES) profile[attack] = multiplier(attack, types);

    return profile;
}

/**
 * Groups the 18 attacking types by the damage they deal to a defender.
 *
 * @param types - Types of the defender
 * @returns Attacking types per multiplier (4, 2, 1, 0.5, 0.25, 0), each list in canonical order
 */
export function weaknesses(types: readonly PokemonType[]): EffectivenessGroups {
    const groups = emptyGroups();

    for (const attack of POKEMON_TYPES) groups[multiplier(attack, types)].push(attack);

    return groups;
}

/**
 * Finds the best multiplier an attacker can reach with several move types.
 *
 * @param attackTypes - Types of the available moves
 * @param defenderTypes - Types of the defender
 * @returns The highest multiplier, or 0 when there is no attack type
 */
export function bestMultiplier(
    attackTypes: readonly PokemonType[],
    defenderTypes: readonly PokemonType[],
): Multiplier {
    let best = 0;

    for (const attack of attackTypes) best = Math.max(best, multiplier(attack, defenderTypes));

    return best as Multiplier;
}

/**
 * Groups every single defending type by the best damage a set of attack types deals to it.
 *
 * Used for offensive coverage: the 2 group lists the types hit super effectively, and the 0.5 and
 * 0 groups list the types the set cannot hurt. Dual-type defenders are not considered here.
 *
 * @param attackTypes - Types of the moves, usually the types of a team
 * @returns Defending types per best multiplier, only 2, 1, 0.5 and 0 are ever filled
 */
export function coverage(attackTypes: readonly PokemonType[]): EffectivenessGroups {
    const groups = emptyGroups();

    for (const defend of POKEMON_TYPES) groups[bestMultiplier(attackTypes, [defend])].push(defend);

    return groups;
}

/**
 * Lists the single defending types that a set of attack types cannot hit super effectively.
 *
 * @param attackTypes - Types of the moves
 * @returns The uncovered defending types in canonical order
 */
export function uncovered(attackTypes: readonly PokemonType[]): PokemonType[] {
    return POKEMON_TYPES.filter((defend) => bestMultiplier(attackTypes, [defend]) < 2);
}

/**
 * Summarises how a team stands against each attacking type.
 *
 * @param team - Types of each member, one inner list per Pokemon
 * @returns One row per attacking type with the number of weak, resistant, immune and neutral members
 */
export function teamDefense(team: readonly (readonly PokemonType[])[]): TeamDefenseRow[] {
    return POKEMON_TYPES.map((type) => {
        const row: TeamDefenseRow = { type, weak: 0, resist: 0, immune: 0, neutral: 0 };

        for (const member of team) {
            const value = multiplier(type, member);

            if (value === 0) row.immune += 1;
            else if (value > 1) row.weak += 1;
            else if (value < 1) row.resist += 1;
            else row.neutral += 1;
        }

        return row;
    });
}

/**
 * Lists the attacking types that threaten a team: more members are weak than resistant or immune.
 *
 * @param team - Types of each member, one inner list per Pokemon
 * @returns The risky attacking types in canonical order
 */
export function teamGaps(team: readonly (readonly PokemonType[])[]): PokemonType[] {
    return teamDefense(team)
        .filter((row) => row.weak > row.resist + row.immune)
        .map((row) => row.type);
}
