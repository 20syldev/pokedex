"use client";

import { Section } from "@/components/detail/Section";
import { useI18n } from "@/hooks/useI18n";

interface EntryProps {
    id: number;
    flavor: string;
    flavorLang?: "en";
}

/**
 * The Pokedex entry of a Pokemon, in the language on screen.
 *
 * A French page whose dataset lacks the French sentence shows the English one, marked as such.
 *
 * @param id - National dex number
 * @param flavor - Entry of the French dataset
 * @param flavorLang - Set when that entry is not French
 */
export function Entry({ id, flavor, flavorLang }: EntryProps) {
    const i18n = useI18n();
    const english = i18n.texts?.pokemon[id - 1]?.[2];

    return (
        <Section title={i18n.t("detail.entry")}>
            <p
                lang={english ? undefined : flavorLang}
                className="rounded-2xl border-2 border-l-8 border-type bg-card p-4 leading-relaxed"
            >
                {english ?? flavor}
            </p>
        </Section>
    );
}
