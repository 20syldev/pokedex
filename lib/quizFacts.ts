import type { EvolutionNode, Pokemon, PokemonType } from "@/types/pokemon";

import { chainIds, getChainOf } from "./evolution";
import { statTotal } from "./format";
import { getById } from "./pokemon";
import type { QuizEntry } from "./quiz";
import { QUIZ_MASK } from "./quizQuestions";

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

interface Word {
    text: string;
    start: number;
    end: number;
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

// Frequent French words that must not be masked just because a name happens to contain them
const PLAIN_WORDS = new Set(
    (
        "alors aussi avec bien chez comme contre cette dans depuis donc dont elle elles entre fait " +
        "jour leur leurs lors mais meme mieux plus pour pokemon puis quand sans sont sous tous " +
        "tout toute tres vers"
    ).split(" "),
);

// Descriptions that fit several Pokemon or say nothing to tell theirs apart, mostly Paradox ones
const VAGUE_CLUES: ReadonlySet<number> = new Set([
    984, 990, 991, 992, 993, 994, 995, 1005, 1006, 1010, 1022, 1023,
]);

// Shortest word, or start of a name, that gives it away: "bulbe" for Bulbizarre
const HINT_LENGTH = 4;

// Shortest piece shared anywhere with a name that gives it away: "cailloux" for Racaillou
const SHARED_LENGTH = 5;

// A description with a larger share of masked words says too little to be asked
const MAX_MASKED_SHARE = 0.25;

/**
 * Lowers a word and removes its accents and ligatures.
 *
 * @param word - Any word
 * @returns The comparable form, without accents and with joined letters split in two
 */
export function foldWord(word: string): string {
    return word
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replaceAll("œ", "oe")
        .replaceAll("æ", "ae");
}

/**
 * Writes doubled letters once, so "flammes" can be compared with "Roitiflam".
 *
 * @param text - Folded text
 * @returns The text without any letter twice in a row
 */
function undouble(text: string): string {
    return text.replace(/(.)\1/g, "$1");
}

/**
 * Cuts a text into words made of letters and digits, with their position.
 *
 * @param text - Any text
 * @returns The folded words in order
 */
function wordsOf(text: string): Word[] {
    return Array.from(text.matchAll(/[\p{L}\p{M}\p{N}]+/gu), (match) => ({
        text: foldWord(match[0]),
        start: match.index,
        end: match.index + match[0].length,
    }));
}

/**
 * Writes a name as one folded word, "M. Mime" becomes "mmime".
 *
 * @param name - French name of a Pokemon
 * @returns The folded letters and digits, without spaces
 */
function compactName(name: string): string {
    return wordsOf(name)
        .map((word) => word.text)
        .join("");
}

/**
 * Finds where a name is written in a list of words, in one word or several, plural included.
 *
 * @param words - Words of the text
 * @param name - French name of a Pokemon
 * @returns The first and last word index of every mention
 */
function findName(words: readonly Word[], name: string): [number, number][] {
    const target = compactName(name);
    const found: [number, number][] = [];

    for (let first = 0; first < words.length; first += 1) {
        let joined = "";

        for (let last = first; last < words.length && joined.length < target.length; last += 1) {
            joined += words[last].text;

            if (joined === target || joined === `${target}s`) found.push([first, last]);
        }
    }

    return found;
}

/**
 * Tells whether two words have a run of SHARED_LENGTH letters in common.
 *
 * @param word - Folded word of the description
 * @param name - Folded name without spaces
 * @returns True when some piece of that length is in both
 */
function sharesPiece(word: string, name: string): boolean {
    for (let start = 0; start + SHARED_LENGTH <= word.length; start += 1) {
        if (name.includes(word.slice(start, start + SHARED_LENGTH))) return true;
    }

    return false;
}

/**
 * Tells whether one word of a description hints at a name, even without spelling it.
 *
 * A word hints when it starts like the name, is a piece of it, holds one of its parts or shares a
 * long run of letters with it. Doubled letters, the plural and a final e do not hide a root, as in
 * "perle" for Coquiperl.
 *
 * @param word - Folded word of the description
 * @param name - French name of a Pokemon
 * @returns True when the word must be masked
 */
export function hintsAt(word: string, name: string): boolean {
    const parts = wordsOf(name).map((part) => part.text);
    const full = parts.join("");

    if (word.length >= 3 && parts.includes(word)) return true;
    if (word.length < HINT_LENGTH || PLAIN_WORDS.has(word)) return false;

    const singular = word.length > HINT_LENGTH ? word.replace(/[sx]$/, "") : word;
    const root = undouble(word).replace(/[sx]$/, "").replace(/e$/, "");

    return (
        full.includes(singular) ||
        (root.length >= HINT_LENGTH && undouble(full).includes(root)) ||
        sharesPiece(word, full) ||
        [full, ...parts].some(
            (part) =>
                part.length >= HINT_LENGTH &&
                (word.includes(part) || word.startsWith(part.slice(0, HINT_LENGTH))),
        )
    );
}

/**
 * Hides every name of a family, and every word hinting at one, in a description.
 *
 * @param text - Flavor text
 * @param names - French names of the Pokemon and of its whole evolution family
 * @returns The masked text, or null when too much of it had to be hidden
 */
export function maskClue(text: string, names: readonly string[]): string | null {
    const words = wordsOf(text);
    const hidden = new Set<number>();
    const named = new Set<number>();
    const spans: [number, number][] = [];

    for (const name of names) {
        for (const span of findName(words, name)) {
            spans.push(span);
            named.add(span[0]);
        }

        words.forEach((word, index) => {
            if (hintsAt(word.text, name)) spans.push([index, index]);
        });
    }

    for (const [first, last] of spans) {
        for (let index = first; index <= last; index += 1) hidden.add(index);
    }

    if (hidden.size > words.length * MAX_MASKED_SHARE) return null;

    let result = "";
    let cursor = 0;

    for (let index = 0; index < words.length; index += 1) {
        if (!hidden.has(index)) continue;

        const first = index;

        while (hidden.has(index + 1)) index += 1;

        let before = text.slice(cursor, words[first].start);

        // An elision would tell that the hidden name starts with a vowel, other words keep theirs
        if (named.has(first)) {
            before = before.replace(
                /(^|\s)([DdLl]|[Qq]u|(?:[Ll]ors|[Pp]uis|[Jj]us)qu)’$/,
                "$1$2e ",
            );
        }

        result += before + QUIZ_MASK;
        cursor = words[index].end;
    }

    return result + text.slice(cursor);
}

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
