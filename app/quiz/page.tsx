import type { Metadata } from "next";

import { PageShell } from "@/components/PageShell";
import { Quiz } from "@/components/quiz/Quiz";
import { getAll } from "@/lib/pokemon";
import { buildQuizFacts } from "@/lib/quizFacts";

export const metadata: Metadata = {
    title: "Quiz Pokémon",
    description:
        "Silhouettes, types, évolutions, descriptions : quatre modes de quiz et un défi chaque jour pour gagner des pièces.",
};

// Fact sheets for the client quiz, so the full dataset (about 660 KB) never reaches the browser
const FACTS = buildQuizFacts(getAll());

/**
 * Quiz page: the questions are drawn in the browser from the facts built on the server.
 */
export default function QuizPage() {
    return (
        <PageShell title="Quiz" subtitle="Testez vos connaissances Pokémon">
            <Quiz facts={FACTS} />
        </PageShell>
    );
}
