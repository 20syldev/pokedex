import type { Metadata } from "next";
import { Suspense } from "react";

import { PokemonExplorer } from "@/components/list/Explorer";
import { ListSkeleton } from "@/components/list/ListSkeleton";
import { PageShell } from "@/components/PageShell";
import { POKEMON_COUNT } from "@/lib/constants";
import { formatCount } from "@/lib/format";

export const metadata: Metadata = {
    title: { absolute: "Pokédex de poche" },
    description: `Cherchez, filtrez et triez les ${formatCount(POKEMON_COUNT)} Pokémon de Kanto à Paldea.`,
};

/**
 * Home page: the full Pokedex with search, filters and sort.
 *
 * The explorer reads the URL query on the client, so it sits in a Suspense boundary and the static
 * export ships the skeleton as the first paint. The full trainer card is rendered by the footer
 * on this route only.
 */
export default function Home() {
    return (
        <PageShell
            title="Pokédex"
            subtitle={`${formatCount(POKEMON_COUNT)} Pokémon, de Kanto à Paldea`}
        >
            <Suspense fallback={<ListSkeleton />}>
                <PokemonExplorer />
            </Suspense>
        </PageShell>
    );
}
