import { POKEMON_COUNT } from "./constants";

export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

export interface ShareData {
    title: string;
    text: string;
    url: string;
}

/**
 * Reads one Pokemon id from a query string value.
 *
 * @param raw - The raw value, for example "25", or null when the parameter is missing
 * @returns The id when it is an integer of the dataset, otherwise undefined
 */
export function parseId(raw: string | null | undefined): number | undefined {
    if (raw === null || raw === undefined || !/^\d{1,4}$/.test(raw.trim())) return undefined;

    const id = Number(raw.trim());

    return id >= 1 && id <= POKEMON_COUNT ? id : undefined;
}

/**
 * Reads a comma separated list of Pokemon ids from a query string value.
 *
 * @param raw - The raw value, for example "1,4,7", or null when the parameter is missing
 * @param max - Maximum number of ids kept
 * @returns Unique valid ids in the written order, invalid entries are dropped
 */
export function parseIds(raw: string | null | undefined, max: number): number[] {
    if (!raw) return [];

    const ids = raw
        .split(",")
        .map((part) => parseId(part))
        .filter((id): id is number => id !== undefined);

    return [...new Set(ids)].slice(0, max);
}

/**
 * Writes ids as a comma separated query string value.
 *
 * @param ids - Pokemon ids in the wanted order
 * @returns The value, for example "1,4,7"
 */
export function formatIds(ids: readonly number[]): string {
    return ids.join(",");
}

/**
 * Builds a link to the current page with the given query parameters.
 *
 * Empty values are skipped and the existing query string is replaced.
 *
 * @param pageUrl - Absolute URL of the page, with or without a query string
 * @param params - Query parameters to write
 * @returns The absolute URL with the new query string
 */
export function buildShareUrl(pageUrl: string, params: Record<string, string | undefined>): string {
    const url = new URL(pageUrl);

    url.search = "";
    url.hash = "";

    for (const [key, value] of Object.entries(params)) {
        if (value) url.searchParams.set(key, value);
    }

    return url.toString().replace(/%2C/gi, ",");
}

/**
 * Shares a link with the Web Share API when the browser has it, otherwise copies it.
 *
 * @param data - Title, text and URL to share
 * @returns "shared" or "copied" on success, "cancelled" when the user closed the share sheet, "failed" otherwise
 */
export async function shareLink(data: ShareData): Promise<ShareOutcome> {
    if (typeof navigator === "undefined") return "failed";

    if (typeof navigator.share === "function") {
        try {
            await navigator.share(data);

            return "shared";
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
        }
    }

    try {
        await navigator.clipboard.writeText(data.url);

        return "copied";
    } catch {
        return "failed";
    }
}

/**
 * Tells whether the browser can open its native share sheet.
 *
 * @returns True when navigator.share exists
 */
export function canShareNatively(): boolean {
    return typeof navigator !== "undefined" && typeof navigator.share === "function";
}
