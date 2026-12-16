import { describe, expect, it } from "vitest";

import evolutions from "@/data/evolutions.json";
import en from "@/i18n/en.json";
import fr from "@/i18n/fr.json";
import { ENGLISH } from "@/lib/english";
import { getAll, search } from "@/lib/pokemon";
import type { EvolutionChain, EvolutionNode } from "@/types/pokemon";

import { errorKey } from "../errors";
import { formatCount, formatDecimal, formatHeight, formatWeight, typeName } from "../format";
import { createTranslator, FRENCH, type MessageKey } from "../i18n";

/**
 * Flattens a dictionary into its sentences.
 *
 * @param node - Dictionary or branch of it
 * @param path - Dotted key of the branch
 * @returns The sentence or plural pair of every key
 */
function sentences(node: object, path = ""): Map<string, string | Record<string, string>> {
    const found = new Map<string, string | Record<string, string>>();

    for (const [name, value] of Object.entries(node)) {
        const key = path + name;
        const plural = typeof value === "object" && ("one" in value || "other" in value);

        if (typeof value === "string" || plural) found.set(key, value);
        else sentences(value, `${key}.`).forEach((text, inner) => found.set(inner, text));
    }

    return found;
}

/**
 * Lists the values a sentence expects, over all its plural forms.
 *
 * @param text - Sentence or plural pair
 * @returns The names between braces, sorted and without repeats
 */
function placeholders(text: string | Record<string, string>): string[] {
    const all = typeof text === "string" ? text : Object.values(text).join(" ");

    return [...new Set(all.match(/\{\w+\}/g))].sort();
}

/**
 * Lists the Pokemon that have an evolution trigger in a tree.
 *
 * @param node - Root of the tree
 * @returns Their dex numbers
 */
function triggered(node: EvolutionNode): number[] {
    return [...(node.trigger ? [node.id] : []), ...node.children.flatMap(triggered)];
}

const french = sentences(fr);
const english = sentences(en);

describe("dictionaries", () => {
    it("have the same keys in both languages", () => {
        const missingInEnglish = [...french.keys()].filter((key) => !english.has(key));
        const missingInFrench = [...english.keys()].filter((key) => !french.has(key));

        expect({ missingInEnglish, missingInFrench }).toEqual({
            missingInEnglish: [],
            missingInFrench: [],
        });
    });

    it("write every sentence, with both forms of a plural", () => {
        for (const [key, text] of [...french, ...english]) {
            const forms = typeof text === "string" ? [text] : [text.one, text.other];

            expect(
                forms.every((form) => typeof form === "string" && form.trim() !== ""),
                key,
            ).toBe(true);
        }
    });

    it("expect the same values in both languages", () => {
        for (const [key, text] of french) {
            expect(placeholders(english.get(key) ?? ""), key).toEqual(placeholders(text));
        }
    });
});

describe("English data", () => {
    it("names and describes every Pokemon with all its abilities", () => {
        const texts = ENGLISH.texts!.pokemon;

        expect(texts).toHaveLength(getAll().length);

        for (const pokemon of getAll()) {
            const [name, genus, flavor, abilities] = texts[pokemon.id - 1]!;

            expect([name, genus, flavor, ...abilities].every(Boolean), pokemon.slug).toBe(true);
            expect(abilities, pokemon.slug).toHaveLength(pokemon.abilities.length);
        }
    });

    it("words every evolution rule", () => {
        const chains = evolutions as unknown as EvolutionChain[];
        const ids = chains.flatMap((chain) => triggered(chain.chain));
        const triggers = ENGLISH.texts!.triggers;

        expect(ids.filter((id) => !triggers[id])).toEqual([]);
    });
});

describe("translator", () => {
    it("picks the plural form and groups digits the way of each language", () => {
        const french = createTranslator("fr", fr);
        const english = createTranslator("en", en);

        expect(french.t("counts.coins", { count: 1 })).toBe("1 pièce");
        expect(french.t("counts.coins", { count: 1025 })).toBe("1 025 pièces");
        expect(english.t("counts.coins", { count: 0 })).toBe("0 coins");
        expect(english.t("counts.coins", { count: 1025 })).toBe("1,025 coins");
        expect(english.t("common.number", { id: 1025 })).toBe("number 1025");
    });

    it("writes numbers, measures and names in English", () => {
        expect(formatCount(12345, "en")).toBe("12,345");
        expect(formatDecimal(6.9, 1, "en")).toBe("6.9");
        expect(formatHeight(0.7, "en")).toBe("0.7 m");
        expect(formatWeight(6.9, "en")).toBe("6.9 kg");
        expect(typeName("fire", ENGLISH)).toBe("Fire");
        expect(typeName("fire", FRENCH)).toBe("Feu");
        expect(ENGLISH.name({ id: 1, name: "Bulbizarre" })).toBe("Bulbasaur");
        expect(ENGLISH.list(["a", "b", "c"])).toBe("a, b and c");
    });

    it("never leaves French punctuation at the start of a line", () => {
        const spaced = /[^\u00a0] [?!:;%»]|« /;

        for (const [key, text] of french) {
            const form = typeof text === "string" ? key : `${key}.other`;

            expect(FRENCH.t(form as MessageKey, { count: 2 }), key).not.toMatch(spaced);
        }

        expect(FRENCH.t("counts.coins", { count: 2 })).toBe("2 pièces");
    });

    it("keeps the French name of an English list for the search", () => {
        const list = ENGLISH.localize(getAll());

        expect(search(list, "Dracaufeu").map((pokemon) => pokemon.name)).toEqual(["Charizard"]);
        expect(search(list, "evoli")[0]?.name).toBe("Eevee");
        expect(search(list, "charizard")[0]?.name).toBe("Charizard");
        expect(search(list, "dr").some((pokemon) => pokemon.name === "Charizard")).toBe(false);
        expect(search(getAll(), "charizard")[0]?.name).toBe("Dracaufeu");
    });

    it("prefers the precise sentence of a refusal", () => {
        expect(errorKey("auth", "login")).toBe("errors.login.auth");
        expect(errorKey("auth", "team")).toBe("errors.auth");
        expect(errorKey("network")).toBe("errors.network");
    });
});
