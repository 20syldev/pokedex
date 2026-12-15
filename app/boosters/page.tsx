import type { Metadata } from "next";

import { BoosterGame } from "@/components/boosters/BoosterGame";
import { CoinBalance } from "@/components/boosters/CoinBalance";
import { PageShell } from "@/components/PageShell";
import { buildEntries } from "@/lib/boosters";
import { getAll } from "@/lib/pokemon";

export const metadata: Metadata = {
    title: "Boosters",
    description:
        "Ouvrez des boosters de cinq cartes avec vos pièces pour compléter votre collection de Pokémon. Les taux de drop sont affichés.",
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
            title="Boosters"
            subtitle="Ouvrez des paquets de cinq cartes"
            actions={<CoinBalance />}
        >
            <BoosterGame entries={entries} />
        </PageShell>
    );
}
