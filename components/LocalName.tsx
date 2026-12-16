"use client";

import { useI18n } from "@/hooks/useI18n";
import type { Named } from "@/lib/i18n";

/**
 * The name of a Pokemon in the language on screen, for the server components.
 *
 * @param id - National dex number
 * @param name - French name of the dataset
 * @returns The localised name
 */
export function LocalName({ id, name }: Named) {
    return useI18n().name({ id, name });
}
