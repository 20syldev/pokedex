import type { Metadata } from "next";
import { Suspense } from "react";

import { CompareView } from "@/components/compare/CompareView";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
    title: "Comparer",
    description:
        "Comparez jusqu’à trois Pokémon : statistiques, radar, taille, poids, types et faiblesses.",
};

/**
 * Comparison page: the client view sits in a Suspense boundary because it reads the query string.
 *
 * The fallback keeps the page title and the main landmark while the client takes over, so the
 * static export has real content.
 */
export default function ComparePage() {
    return (
        <Suspense
            fallback={
                <PageShell title="Comparer" subtitle="Chargement">
                    {null}
                </PageShell>
            }
        >
            <CompareView />
        </Suspense>
    );
}
