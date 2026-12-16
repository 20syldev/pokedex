import type { Metadata } from "next";
import { Suspense } from "react";

import { DocumentTitle } from "@/components/DocumentTitle";
import { PokemonExplorer } from "@/components/list/Explorer";
import { ListSkeleton } from "@/components/list/ListSkeleton";
import { PageShell } from "@/components/PageShell";
import { Text } from "@/components/Text";
import { POKEMON_COUNT } from "@/lib/constants";
import { FRENCH } from "@/lib/i18n";

export const metadata: Metadata = {
    title: { absolute: FRENCH.t("site.name") },
    description: FRENCH.t("pages.home.description", { total: POKEMON_COUNT }),
};

/**
 * Home page: the full Pokedex with search, filters and sort.
 *
 * The explorer reads the URL query on the client, so it sits in a Suspense boundary and the static
 * export ships the skeleton as the first paint.
 */
export default function Home() {
    return (
        <PageShell
            title={<Text id="pages.home.title" />}
            subtitle={<Text id="pages.home.subtitle" values={{ total: POKEMON_COUNT }} />}
        >
            <DocumentTitle />
            <Suspense fallback={<ListSkeleton />}>
                <PokemonExplorer />
            </Suspense>
        </PageShell>
    );
}
