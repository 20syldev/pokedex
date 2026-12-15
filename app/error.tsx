"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/EmptyState";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";

interface ErrorPageProps {
    error: Error & { digest?: string };
    reset: () => void;
}

/**
 * Error boundary of the app in the Dex style, with a retry button and a way back home.
 *
 * @param reset - Re-renders the segment that failed
 */
export default function ErrorPage({ reset }: ErrorPageProps) {
    return (
        <PageShell title="Oups" subtitle="Une erreur est survenue">
            <EmptyState
                icon={TriangleAlert}
                title="Quelque chose s’est mal passé"
                description="Réessayez, ou revenez au Pokédex si le problème persiste."
                action={
                    <>
                        <Button size="lg" onClick={reset}>
                            Réessayer
                        </Button>
                        <Button asChild size="lg" variant="outline">
                            <Link href="/">Retour au Pokédex</Link>
                        </Button>
                    </>
                }
            />
        </PageShell>
    );
}
