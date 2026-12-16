import type { Metadata } from "next";

import { Meadow } from "@/components/meadow/Meadow";
import { PageShell } from "@/components/PageShell";
import { buildDwellers } from "@/lib/meadow";
import { getAll } from "@/lib/pokemon";

export const metadata: Metadata = {
    title: "Hautes herbes",
    description:
        "Parcourez une grande carte, fouillez les herbes qui bruissent et ramassez des pièces pour vos boosters.",
};

/**
 * Tall grass game page: the map and its counters.
 *
 * The Pokemon that can peek out are reduced to their id and name here, on the server.
 */
export default function MeadowPage() {
    return (
        <PageShell
            title="Hautes herbes"
            subtitle="Fouillez ce qui bruisse"
            className="gap-3 pt-3 lg:pt-5"
        >
            <Meadow dwellers={buildDwellers(getAll())} />
        </PageShell>
    );
}
