import type { Metadata } from "next";

import { Tracker } from "@/components/collection/Tracker";
import { PageShell } from "@/components/PageShell";
import { getAll } from "@/lib/pokemon";
import type { TrackEntry } from "@/lib/progress";

export const metadata: Metadata = {
    title: "Collection",
    description:
        "Suivez les Pokémon que vous avez vus et capturés, par génération et par type, et sauvegardez votre collection.",
};

// Compact entries for the client tracker, so the full dataset (about 660 KB) never reaches the browser
const ENTRIES: TrackEntry[] = getAll().map((pokemon) => ({
    id: pokemon.id,
    slug: pokemon.slug,
    name: pokemon.name,
    types: pokemon.types,
    generation: pokemon.generation,
}));

/**
 * Collection page: progress, filterable grid of every Pokemon and the backup tools.
 */
export default function CollectionPage() {
    return (
        <PageShell title="Collection" subtitle="Vus et capturés">
            <Tracker entries={ENTRIES} />
        </PageShell>
    );
}
