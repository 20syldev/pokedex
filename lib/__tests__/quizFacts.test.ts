import { describe, expect, it } from "vitest";

import { chainIds, getChainOf } from "../evolution";
import { getAll, getById, normalize } from "../pokemon";
import { buildQuizFacts, foldWord, hintsAt, maskClue } from "../quizFacts";
import { QUIZ_MASK } from "../quizQuestions";

// Facts of the whole dex, built once
const FACTS = buildQuizFacts(getAll());

/**
 * Cuts a text into words without accents, independently of the code under test.
 *
 * @param text - Any text
 * @returns The words in lower case
 */
function words(text: string): string[] {
    return normalize(text.replaceAll("œ", "oe").replaceAll("Œ", "oe")).split(" ");
}

/**
 * Lists the folded names of the whole evolution family of a Pokemon.
 *
 * @param id - National dex number
 * @returns One list of words per family member
 */
function familyNames(id: number): string[][] {
    return chainIds(getChainOf(id)!.chain).map((member) => words(getById(member)!.name));
}

describe("masking", () => {
    it("folds accents and ligatures", () => {
        expect(foldWord("Œuf")).toBe("oeuf");
        expect(foldWord("Évoli")).toBe("evoli");
    });

    it("hides a name, its plural, and words that hint at it", () => {
        expect(hintsAt("bulbe", "Bulbizarre")).toBe(true);
        expect(hintsAt("carapace", "Carapuce")).toBe(true);
        expect(hintsAt("cailloux", "Racaillou")).toBe(true);
        expect(hintsAt("dans", "Bulbizarre")).toBe(false);
        expect(hintsAt("perle", "Coquiperl")).toBe(true);
        expect(hintsAt("flammes", "Roitiflam")).toBe(true);
        expect(hintsAt("glace", "Bekaglaçon")).toBe(true);
        expect(hintsAt("tout", "Avaltout")).toBe(false);

        const clue = maskClue(
            "On voit souvent des Magnétis près des centrales, et ils aiment beaucoup le courant.",
            ["Magnéti"],
        );

        expect(clue).toContain(`des ${QUIZ_MASK} près`);
    });

    it("does not let an elision tell that the hidden name starts with a vowel", () => {
        const clue = maskClue("La grande queue d’Évoli est très douce et touffue au réveil.", [
            "Évoli",
        ]);

        expect(clue).toBe(`La grande queue de ${QUIZ_MASK} est très douce et touffue au réveil.`);
    });

    it("keeps the elision of a hidden word that is not a name", () => {
        const clue = maskClue(
            "Il émet des décharges à partir de l’électricité statique de sa fourrure.",
            ["Électhor"],
        );

        expect(clue).toContain(`de l’${QUIZ_MASK} statique`);
    });

    it("gives up when too little would be left", () => {
        expect(maskClue("Mew et Mewtwo.", ["Mew", "Mewtwo"])).toBeNull();
    });

    it("never leaves a family name in any description", () => {
        for (const fact of FACTS) {
            if (fact.clue === null) continue;

            const clue = words(fact.clue);
            const joined = ` ${clue.join(" ")} `;

            for (const name of familyNames(fact.id)) {
                const compact = name.join("");

                expect(joined, fact.name).not.toContain(` ${name.join(" ")} `);
                expect(clue, fact.name).not.toContain(compact);
                expect(clue, fact.name).not.toContain(`${compact}s`);

                if (compact.length >= 6) {
                    expect(clue.join(""), fact.name).not.toContain(compact);
                }
            }
        }
    });

    it("never leaves a word starting like a family name", () => {
        const plain = new Set(["alors", "comme", "contre", "depuis", "entre", "pokemon", "toute"]);

        for (const fact of FACTS) {
            if (fact.clue === null) continue;

            const starts = familyNames(fact.id)
                .map((name) => name.join(""))
                .filter((name) => name.length >= 5)
                .map((name) => name.slice(0, 5));

            for (const word of words(fact.clue)) {
                if (plain.has(word)) continue;

                expect(
                    starts.filter((start) => word.startsWith(start)),
                    `${fact.name}: ${word}`,
                ).toEqual([]);
            }
        }
    });

    it("never asks about a description too vague to point at one Pokemon", () => {
        for (const id of [990, 992, 1010, 1023]) expect(FACTS[id - 1].clue).toBeNull();

        expect(FACTS[985 - 1].clue).not.toBeNull();
    });

    it("keeps every usable description different, and drops the shared ones", () => {
        const clues = FACTS.flatMap((fact) => fact.clue ?? []);

        expect(clues.length).toBeGreaterThan(1000);
        expect(new Set(clues).size).toBe(clues.length);
        expect(FACTS.filter((fact) => fact.clue === null).map((fact) => fact.name)).toEqual(
            expect.arrayContaining(["Cancrelove", "Bamboiselle", "Katagami"]),
        );
    });
});

describe("facts", () => {
    it("names a next evolution only when there is exactly one", () => {
        const next = (id: number) => FACTS[id - 1].evolvesTo;

        expect(next(1)).toBe(2);
        expect(next(3)).toBeNull();
        expect(next(133)).toBeNull();
        expect(next(290)).toBeNull();
        expect(next(128)).toBeNull();
    });

    it("lists the other Pokemon a description names, and the types an ability alters", () => {
        expect(FACTS[383 - 1].mentions).toContain(382);
        expect(FACTS[94 - 1].altered).toEqual([]);
        expect(FACTS[92 - 1].altered).toEqual(["ground"]);
        expect(FACTS[1 - 1].mentions).toEqual([]);
    });
});
