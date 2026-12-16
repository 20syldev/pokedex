import type { Metadata } from "next";

import { DocumentTitle } from "@/components/DocumentTitle";
import { PageShell } from "@/components/PageShell";
import { Quiz } from "@/components/quiz/Quiz";
import { Text } from "@/components/Text";
import { FRENCH } from "@/lib/i18n";
import { getAll } from "@/lib/pokemon";
import { buildQuizFacts } from "@/lib/quizFacts";

export const metadata: Metadata = {
    title: FRENCH.t("pages.quiz.title"),
    description: FRENCH.t("pages.quiz.description"),
};

// Fact sheets for the client quiz, so the full dataset (about 660 KB) never reaches the browser
const FACTS = buildQuizFacts(getAll());

/**
 * Quiz page: the questions are drawn in the browser from the facts built on the server.
 */
export default function QuizPage() {
    return (
        <PageShell
            title={<Text id="pages.quiz.heading" />}
            subtitle={<Text id="pages.quiz.subtitle" />}
        >
            <DocumentTitle id="pages.quiz.title" />
            <Quiz facts={FACTS} />
        </PageShell>
    );
}
