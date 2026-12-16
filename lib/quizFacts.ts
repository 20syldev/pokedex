import type { EvolutionNode, Pokemon, PokemonType } from "@/types/pokemon";

import { compactName, maskClue, type Word, wordsOf } from "./clue";
import { chainIds, getChainOf } from "./evolution";
import { statTotal } from "./format";
import { getById } from "./pokemon";
import type { QuizEntry } from "./quiz";

export { foldWord, hintsAt, maskClue } from "./clue";

export interface QuizFact extends QuizEntry {
    height: number;
    weight: number;
    total: number;
    family: number;
    evolvesTo: number | null;
    clue: string | null;
    mentions: number[];
    altered: PokemonType[];
}

// Attack types whose damage an ability cancels, halves or doubles, keyed by French ability name
const ABILITY_TYPES: Readonly<Record<string, readonly PokemonType[]>> = {
    Lévitation: ["ground"],
    "Absorbe-Terre": ["ground"],
    "Absorbe-Eau": ["water"],
    Lavabo: ["water"],
    "Peau Sèche": ["water", "fire"],
    "Absorbe-Volt": ["electric"],
    Paratonnerre: ["electric"],
    Motorisé: ["electric"],
    Torche: ["fire"],
    "Bien Cuit": ["fire"],
    Ignifugé: ["fire"],
    Aquabulle: ["fire"],
    "Boule de Poils": ["fire"],
    Isograisse: ["fire", "ice"],
    Herbivore: ["grass"],
    "Sel Purificateur": ["ghost"],
};

// Descriptions that fit several Pokemon or say nothing to tell theirs apart, mostly Paradox ones
const VAGUE_CLUES: ReadonlySet<number> = new Set([
    984, 990, 991, 992, 993, 994, 995, 1005, 1006, 1010, 1022, 1023,
]);

/**
 * Finds the node of a Pokemon inside an evolution tree.
 *
 * @param node - Root of the tree
 * @param id - National dex number
 * @returns The node, or undefined when the tree does not hold this Pokemon
 */
function findNode(node: EvolutionNode, id: number): EvolutionNode | undefined {
    if (node.id === id) return node;

    for (const child of node.children) {
        const found = findNode(child, id);

        if (found) return found;
    }

    return undefined;
}

/**
 * Prepares the search of every name of a list in a text, far faster than one search per name.
 *
 * @param list - Pokemon whose names are looked for
 * @returns A function giving the ids of the Pokemon named in some words, plural included
 */
function nameIndex(list: readonly Pokemon[]): (words: readonly Word[]) => Set<number> {
    const owners = new Map<string, number[]>();
    let longest = 0;

    for (const { id, name } of list) {
        const key = compactName(name);

        owners.set(key, [...(owners.get(key) ?? []), id]);
        longest = Math.max(longest, key.length + 1);
    }

    return (words) => {
        const found = new Set<number>();

        for (let first = 0; first < words.length; first += 1) {
            let joined = "";

            for (let last = first; last < words.length; last += 1) {
                joined += words[last].text;

                if (joined.length > longest) break;

                const singular = joined.endsWith("s") ? joined.slice(0, -1) : joined;

                for (const id of owners.get(joined) ?? []) found.add(id);

                for (const id of owners.get(singular) ?? []) found.add(id);
            }
        }

        return found;
    };
}

/**
 * Builds what the quiz needs to know about each Pokemon.
 *
 * Run it on the server and hand the result to the client: it imports the whole dataset, and the
 * descriptions leave the server already masked. A description shared by several Pokemon, or too
 * vague to point at one, is dropped since no answer to it would be the only right one.
 *
 * @param list - Pokemon to ask about, normally all of them
 * @returns One fact sheet per Pokemon, in the same order
 */
export function buildQuizFacts(list: readonly Pokemon[]): QuizFact[] {
    const uses = new Map<string, number>();

    for (const pokemon of list) uses.set(pokemon.flavor, (uses.get(pokemon.flavor) ?? 0) + 1);

    const namedIn = nameIndex(list);

    return list.map((pokemon) => {
        const chain = getChainOf(pokemon.id)?.chain;
        const family = chain ? chainIds(chain) : [pokemon.id];
        const children = (chain && findNode(chain, pokemon.id)?.children) ?? [];
        const names = family.flatMap((id) => getById(id)?.name ?? []);

        return {
            id: pokemon.id,
            name: pokemon.name,
            types: pokemon.types,
            generation: pokemon.generation,
            height: pokemon.height,
            weight: pokemon.weight,
            total: statTotal(pokemon.stats),
            family: pokemon.evolution.chain,
            evolvesTo: children.length === 1 ? children[0].id : null,
            clue:
                uses.get(pokemon.flavor) === 1 && !VAGUE_CLUES.has(pokemon.id)
                    ? maskClue(pokemon.flavor, names)
                    : null,
            mentions: [...namedIn(wordsOf(pokemon.flavor))].filter((id) => !family.includes(id)),
            altered: [
                ...new Set(
                    pokemon.abilities.flatMap((ability) => ABILITY_TYPES[ability.name] ?? []),
                ),
            ],
        };
    });
}
