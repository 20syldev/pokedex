import type { Metadata } from "next";

import { Tracker } from "@/components/collection/Tracker";
import { DocumentTitle } from "@/components/DocumentTitle";
import { PageShell } from "@/components/PageShell";
import { Text } from "@/components/Text";
import { FRENCH } from "@/lib/i18n";
import { getAll } from "@/lib/pokemon";
import type { TrackEntry } from "@/lib/progress";

export const metadata: Metadata = {
    title: FRENCH.t("pages.collection.title"),
    description: FRENCH.t("pages.collection.description"),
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
        <PageShell
            title={<Text id="pages.collection.title" />}
            subtitle={<Text id="pages.collection.subtitle" />}
        >
            <DocumentTitle id="pages.collection.title" />
            <Tracker entries={ENTRIES} />
        </PageShell>
    );
}
