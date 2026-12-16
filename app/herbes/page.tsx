import type { Metadata } from "next";

import { DocumentTitle } from "@/components/DocumentTitle";
import { Meadow } from "@/components/meadow/Meadow";
import { PageShell } from "@/components/PageShell";
import { Text } from "@/components/Text";
import { FRENCH } from "@/lib/i18n";
import { buildDwellers } from "@/lib/meadow";
import { getAll } from "@/lib/pokemon";

export const metadata: Metadata = {
    title: FRENCH.t("pages.meadow.title"),
    description: FRENCH.t("pages.meadow.description"),
};

/**
 * Tall grass game page: the map and its counters.
 *
 * The Pokemon that can peek out are reduced to their id and name here, on the server.
 */
export default function MeadowPage() {
    return (
        <PageShell
            title={<Text id="pages.meadow.title" />}
            subtitle={<Text id="pages.meadow.subtitle" />}
            className="gap-3 pt-3 lg:pt-5"
        >
            <DocumentTitle id="pages.meadow.title" />
            <Meadow dwellers={buildDwellers(getAll())} />
        </PageShell>
    );
}
