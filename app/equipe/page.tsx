import type { Metadata } from "next";
import { Suspense } from "react";

import { PageShell } from "@/components/PageShell";
import { TeamView } from "@/components/team/TeamView";

export const metadata: Metadata = {
    title: "Mon équipe",
    description:
        "Composez une équipe de six Pokémon, analysez ses faiblesses et sa couverture, puis partagez-la.",
};

/**
 * Team builder page: the client view sits in a Suspense boundary because it reads the query string.
 *
 * The fallback keeps the page title and the main landmark while the client takes over, so the
 * static export has real content.
 */
export default function TeamPage() {
    return (
        <Suspense
            fallback={
                <PageShell title="Mon équipe" subtitle="Chargement de l’équipe">
                    {null}
                </PageShell>
            }
        >
            <TeamView />
        </Suspense>
    );
}
