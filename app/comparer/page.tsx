import type { Metadata } from "next";
import { Suspense } from "react";

import { CompareView } from "@/components/compare/CompareView";
import { PageShell } from "@/components/PageShell";
import { Text } from "@/components/Text";
import { FRENCH } from "@/lib/i18n";

export const metadata: Metadata = {
    title: FRENCH.t("pages.compare.title"),
    description: FRENCH.t("pages.compare.description"),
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
                <PageShell
                    title={<Text id="pages.compare.title" />}
                    subtitle={<Text id="pages.loading.title" />}
                >
                    {null}
                </PageShell>
            }
        >
            <CompareView />
        </Suspense>
    );
}
