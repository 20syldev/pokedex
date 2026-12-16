import { describe, expect, it } from "vitest";

import { matchOption, moveOption } from "../listbox";

// Labels of the sort list, two of them share their first letter
const LABELS = ["Numéro", "Nom", "Total des statistiques", "Taille", "Poids"];

describe("moveOption", () => {
    it("moves with the arrows without wrapping", () => {
        expect(moveOption(1, "ArrowDown", 5)).toBe(2);
        expect(moveOption(4, "ArrowDown", 5)).toBe(4);
        expect(moveOption(1, "ArrowUp", 5)).toBe(0);
        expect(moveOption(0, "ArrowUp", 5)).toBe(0);
    });

    it("jumps to the ends and ignores other keys", () => {
        expect(moveOption(2, "Home", 5)).toBe(0);
        expect(moveOption(2, "End", 5)).toBe(4);
        expect(moveOption(2, "Enter", 5)).toBeNull();
    });
});

describe("matchOption", () => {
    it("finds a label by its first letters, ignoring accents and capitals", () => {
        expect(matchOption(LABELS, 0, "p")).toBe(4);
        expect(matchOption(LABELS, 0, "TA")).toBe(3);
        expect(matchOption(LABELS, 4, "nume")).toBe(0);
    });

    it("keeps the current option while the letters still match it", () => {
        expect(matchOption(LABELS, 2, "to")).toBe(2);
    });

    it("cycles when one letter is pressed again", () => {
        expect(matchOption(LABELS, 0, "n")).toBe(1);
        expect(matchOption(LABELS, 1, "nn")).toBe(0);
    });

    it("returns null when nothing matches", () => {
        expect(matchOption(LABELS, 0, "z")).toBeNull();
        expect(matchOption(LABELS, 0, "")).toBeNull();
    });
});
