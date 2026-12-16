import type { Metadata } from "next";

import { BoosterGame } from "@/components/boosters/BoosterGame";
import { CoinBalance } from "@/components/boosters/CoinBalance";
import { DocumentTitle } from "@/components/DocumentTitle";
import { PageShell } from "@/components/PageShell";
import { Text } from "@/components/Text";
import { buildEntries } from "@/lib/boosters";
import { FRENCH } from "@/lib/i18n";
import { getAll } from "@/lib/pokemon";

export const metadata: Metadata = {
    title: FRENCH.t("pages.boosters.title"),
    description: FRENCH.t("pages.boosters.description"),
};

/**
 * Booster pack opening page.
 *
 * The rarity of every Pokemon is computed here at build time, so the client receives only the
 * small list it needs to draw packs and never loads the whole Pokemon dataset.
 */
export default function BoostersPage() {
    const entries = buildEntries(getAll());

    return (
        <PageShell
            title={<Text id="pages.boosters.title" />}
            subtitle={<Text id="pages.boosters.subtitle" />}
            actions={<CoinBalance />}
        >
            <DocumentTitle id="pages.boosters.title" />
            <BoosterGame entries={entries} />
        </PageShell>
    );
}
