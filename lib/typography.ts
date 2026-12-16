// Punctuation French puts a space before, or after for the opening quote
const SPACE_BEFORE_MARK = / ([?!:;%»])/g;
const SPACE_AFTER_QUOTE = /« /g;

// Run without a plain space holding a hyphen between two letters, the capture keeps it in the split
const HYPHENATED = /([^ ]*\p{L}-\p{L}[^ ]*)/u;

export interface PhrasePart {
    text: string;
    whole: boolean;
}

/**
 * Binds the spaces French puts around punctuation, so that no line starts with a mark.
 *
 * @param text - French text
 * @returns The text, those spaces made non-breaking
 */
export function frenchSpacing(text: string): string {
    return text.replace(SPACE_BEFORE_MARK, "\u00a0$1").replace(SPACE_AFTER_QUOTE, "«\u00a0");
}

/**
 * Cuts a French sentence so that no line can end inside a hyphenated word or before punctuation.
 *
 * The spaces around punctuation become non-breaking spaces, and each hyphenated word becomes its
 * own part to be drawn on one line.
 *
 * @param text - Sentence to draw
 * @returns The parts in reading order, "whole" marks one that must not be broken
 */
export function splitPhrase(text: string): PhrasePart[] {
    return frenchSpacing(text)
        .split(HYPHENATED)
        .map((part, index) => ({ text: part, whole: index % 2 === 1 }))
        .filter((part) => part.text !== "");
}
