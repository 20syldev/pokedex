import type { Metadata } from "next";

import { PageShell } from "@/components/PageShell";
import { Quiz } from "@/components/quiz/Quiz";
import { getAll } from "@/lib/pokemon";
import type { QuizEntry } from "@/lib/quiz";

export const metadata: Metadata = {
    title: "Quiz : qui est ce Pokémon ?",
    description:
        "Reconnaissez dix Pokémon à leur silhouette, gagnez des pièces et complétez votre Pokédex.",
};

// Compact entries for the client quiz, so the full dataset (about 660 KB) never reaches the browser
const ENTRIES: QuizEntry[] = getAll().map((pokemon) => ({
    id: pokemon.id,
    name: pokemon.name,
    types: pokemon.types,
    generation: pokemon.generation,
}));

/**
 * Quiz page: the silhouette game, built on the server from the compact entries.
 */
export default function QuizPage() {
    return (
        <PageShell title="Quiz" subtitle="Qui est ce Pokémon ?">
            <Quiz entries={ENTRIES} />
        </PageShell>
    );
}
