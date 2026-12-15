import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/EmptyState";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page introuvable" };

/**
 * Not found page in the Dex style, used for unknown routes and for ids outside the dataset.
 */
export default function NotFound() {
    return (
        <PageShell title="Page introuvable" subtitle="Erreur 404">
            <EmptyState
                icon={SearchX}
                title="Ce Pokémon s’est échappé"
                description="La page demandée n’existe pas ou a changé d’adresse."
                action={
                    <Button asChild size="lg">
                        <Link href="/">Retour au Pokédex</Link>
                    </Button>
                }
            />
        </PageShell>
    );
}
