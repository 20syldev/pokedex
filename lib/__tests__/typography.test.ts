import { describe, expect, it } from "vitest";

import { splitPhrase } from "../typography";

/**
 * Lists the parts of a sentence that are held on one line.
 *
 * @param text - Sentence to split
 * @returns The held words, in order
 */
function held(text: string): string[] {
    return splitPhrase(text)
        .filter((part) => part.whole)
        .map((part) => part.text);
}

describe("splitPhrase", () => {
    it("holds an inverted question and its mark together", () => {
        expect(held("Lequel de ces types Pikachu possède-t-il ?")).toEqual(["possède-t-il ?"]);
    });

    it("holds hyphenated names", () => {
        expect(held("Ho-Oh évolue avant Porygon-Z")).toEqual(["Ho-Oh", "Porygon-Z"]);
    });

    it("leaves numbers and lone dashes free", () => {
        expect(held("Temps écoulé -10 s - raté")).toEqual([]);
    });

    it("never lets punctuation start a line", () => {
        const text = splitPhrase("Qui est ce « Pokémon » : lui ?")
            .map((part) => part.text)
            .join("");

        expect(text).toBe("Qui est ce « Pokémon » : lui ?");
    });
});
