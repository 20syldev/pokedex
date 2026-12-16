// Stands in a description for every word that would give the Pokemon away
export const QUIZ_MASK = "???";

export interface Word {
    text: string;
    start: number;
    end: number;
}

// Frequent French words that must not be masked just because a name happens to contain them
const PLAIN_WORDS = new Set(
    (
        "alors aussi avec bien chez comme contre cette dans depuis donc dont elle elles entre fait " +
        "jour leur leurs lors mais meme mieux plus pour pokemon puis quand sans sont sous tous " +
        "tout toute tres vers"
    ).split(" "),
);

// The same kind of words for the English descriptions
export const ENGLISH_PLAIN_WORDS: ReadonlySet<string> = new Set(
    (
        "about after again also always back been before being body both does down each even from " +
        "have into itself just like long made make many more most much once only other over " +
        "people pokemon said says some such than that their them then there these they this " +
        "those through time under until very were what when where which while with would your"
    ).split(" "),
);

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
export function wordsOf(text: string): Word[] {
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
export function compactName(name: string): string {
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
 * @param plain - Everyday words that never give a name away, French by default
 * @returns True when the word must be masked
 */
export function hintsAt(
    word: string,
    name: string,
    plain: ReadonlySet<string> = PLAIN_WORDS,
): boolean {
    const parts = wordsOf(name).map((part) => part.text);
    const full = parts.join("");

    if (word.length >= 3 && parts.includes(word)) return true;
    if (word.length < HINT_LENGTH || plain.has(word)) return false;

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
 * @param plain - Everyday words that never give a name away, French by default
 * @param limit - Largest share of hidden words, beyond which the description is useless
 * @returns The masked text, or null when too much of it had to be hidden
 */
export function maskClue(
    text: string,
    names: readonly string[],
    plain: ReadonlySet<string> = PLAIN_WORDS,
    limit = MAX_MASKED_SHARE,
): string | null {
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
            if (hintsAt(word.text, name, plain)) spans.push([index, index]);
        });
    }

    for (const [first, last] of spans) {
        for (let index = first; index <= last; index += 1) hidden.add(index);
    }

    if (hidden.size > words.length * limit) return null;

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
