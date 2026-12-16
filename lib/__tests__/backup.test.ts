import { describe, expect, it } from "vitest";

import {
    BACKUP_APP,
    BACKUP_VERSION,
    backupFilename,
    createBackup,
    MAX_BACKUP_BYTES,
    parseBackup,
    serializeBackup,
} from "../backup";
import { addCaught, addCoins, EMPTY_COLLECTION } from "../collection";

// Collection with coins, a duplicate and two captures
const STATE = addCoins(addCaught(EMPTY_COLLECTION, [1, 1, 25]).state, 120);

describe("backup file", () => {
    it("wraps the collection with the app and the version", () => {
        const backup = createBackup(STATE, new Date("2026-12-15T10:00:00Z"));

        expect(backup).toEqual({
            app: BACKUP_APP,
            version: BACKUP_VERSION,
            exportedAt: "2026-12-15T10:00:00.000Z",
            collection: STATE,
        });
    });

    it("names the file with the local date", () => {
        expect(backupFilename(new Date(2026, 11, 5, 12))).toBe(
            "pokedex-collection-2026-12-05.json",
        );
    });

    it("round-trips through serialize and parse", () => {
        const result = parseBackup(serializeBackup(STATE));

        expect(result).toEqual({ ok: true, state: STATE });
    });
});

describe("parseBackup", () => {
    const refused = (text: string) => {
        const result = parseBackup(text);

        expect(result.ok).toBe(false);

        return result.ok ? "" : result.error;
    };

    it("refuses text that is not JSON", () => {
        expect(refused("not json")).toBe("Ce fichier n’est pas un JSON valide.");
        expect(refused("")).toContain("JSON");
    });

    it("refuses JSON of another shape", () => {
        expect(refused("null")).toContain("sauvegarde du Pokédex");
        expect(refused("[1,2]")).toContain("sauvegarde du Pokédex");
        expect(refused(JSON.stringify({ app: "other", version: 1, collection: {} }))).toContain(
            "sauvegarde du Pokédex",
        );
    });

    it("refuses a newer version and a missing collection", () => {
        expect(refused(JSON.stringify({ app: BACKUP_APP, version: 99, collection: {} }))).toContain(
            "plus récente",
        );
        expect(refused(JSON.stringify({ app: BACKUP_APP, version: 1 }))).toContain("collection");
    });

    it("refuses a file that is too large", () => {
        expect(refused("x".repeat(MAX_BACKUP_BYTES + 1))).toContain("volumineux");
    });

    it("sanitises the content instead of trusting it", () => {
        const dirty = {
            app: BACKUP_APP,
            version: 1,
            collection: { seen: [1, 99999, "x"], caught: { "25": 2, "0": 5, "7": -1 }, coins: -4 },
        };
        const result = parseBackup(JSON.stringify(dirty));

        expect(result).toEqual({
            ok: true,
            state: { seen: [1, 25], caught: { 25: 2 }, coins: 0, lastDaily: "" },
        });
    });
});
