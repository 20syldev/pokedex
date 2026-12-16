"use client";

import { useI18n } from "@/hooks/useI18n";
import type { MessageKey, Values } from "@/lib/i18n";

interface TextProps {
    id: MessageKey;
    values?: Values;
}

/**
 * One translated sentence, for the server components that cannot read the language themselves.
 *
 * @param id - Key of the sentence in the dictionaries
 * @param values - Values written in its braces
 * @returns The sentence in the language on screen
 */
export function Text({ id, values }: TextProps) {
    return useI18n().t(id, values);
}
