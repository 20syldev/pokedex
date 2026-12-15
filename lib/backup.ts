import { type CollectionState, localDateKey, sanitizeCollection } from "@/lib/collection";

export interface BackupFile {
    app: string;
    version: number;
    exportedAt: string;
    collection: CollectionState;
}

export type BackupResult = { ok: true; state: CollectionState } | { ok: false; error: string };

// Identifier written in every backup, so a file of another app is refused
export const BACKUP_APP = "pokedex-de-poche";

// Backup format version, bumped on a breaking change
export const BACKUP_VERSION = 1;

// Largest file accepted for an import, far above the real size of a full collection (about 20 KB)
export const MAX_BACKUP_BYTES = 1_000_000;

/**
 * Wraps a collection in a backup file object.
 *
 * @param state - Collection to save
 * @param now - Export moment, now by default
 * @returns The object to serialise as JSON
 */
export function createBackup(state: CollectionState, now: Date = new Date()): BackupFile {
    return {
        app: BACKUP_APP,
        version: BACKUP_VERSION,
        exportedAt: now.toISOString(),
        collection: state,
    };
}

/**
 * Builds the name of the downloaded backup file.
 *
 * @param now - Export moment, now by default
 * @returns A name such as "pokedex-collection-2026-12-15.json" using the local date
 */
export function backupFilename(now: Date = new Date()): string {
    return `pokedex-collection-${localDateKey(now)}.json`;
}

/**
 * Serialises a collection to the text of a backup file.
 *
 * @param state - Collection to save
 * @param now - Export moment, now by default
 * @returns Indented JSON ending with a newline
 */
export function serializeBackup(state: CollectionState, now: Date = new Date()): string {
    return `${JSON.stringify(createBackup(state, now), null, 2)}\n`;
}

/**
 * Reads and validates the text of an imported backup file.
 *
 * The collection itself goes through the same sanitising as the stored one, so unknown ids and
 * bad counts are dropped instead of breaking the app.
 *
 * @param text - Raw content of the chosen file
 * @returns The collection to restore, or a French message telling why the file is refused
 */
export function parseBackup(text: string): BackupResult {
    if (text.length > MAX_BACKUP_BYTES) {
        return { ok: false, error: "Ce fichier est trop volumineux pour être une sauvegarde." };
    }

    let parsed: unknown;

    try {
        parsed = JSON.parse(text);
    } catch {
        return { ok: false, error: "Ce fichier n’est pas un JSON valide." };
    }

    if (typeof parsed !== "object" || parsed === null) {
        return { ok: false, error: "Ce fichier ne ressemble pas à une sauvegarde du Pokédex." };
    }

    const file = parsed as Record<string, unknown>;

    if (file.app !== BACKUP_APP) {
        return { ok: false, error: "Ce fichier ne ressemble pas à une sauvegarde du Pokédex." };
    }

    if (typeof file.version !== "number" || file.version > BACKUP_VERSION) {
        return {
            ok: false,
            error: "Cette sauvegarde vient d’une version plus récente du Pokédex.",
        };
    }

    if (typeof file.collection !== "object" || file.collection === null) {
        return { ok: false, error: "La sauvegarde ne contient pas de collection." };
    }

    return { ok: true, state: sanitizeCollection(file.collection) };
}
