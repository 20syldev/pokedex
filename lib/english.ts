import triggers from "@/data/en/evolutions.json";
import pokemon from "@/data/en/pokemon.json";
import en from "@/i18n/en.json";
import type { EnglishPokemon } from "@/types/pokemon";

import { createTranslator } from "./i18n";

// Translator of the English pages, imported on demand so French pages never carry it
export const ENGLISH = createTranslator("en", en, {
    pokemon: pokemon as unknown as EnglishPokemon[],
    triggers: triggers as Record<string, string>,
});
