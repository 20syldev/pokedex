import type { Metadata } from "next";
import { Suspense } from "react";

import { PageShell } from "@/components/PageShell";
import { TeamView } from "@/components/team/TeamView";
import { Text } from "@/components/Text";
import { FRENCH } from "@/lib/i18n";

export const metadata: Metadata = {
    title: FRENCH.t("pages.team.title"),
    description: FRENCH.t("pages.team.description"),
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
                <PageShell
                    title={<Text id="pages.team.title" />}
                    subtitle={<Text id="team.loading" />}
                >
                    {null}
                </PageShell>
            }
        >
            <TeamView />
        </Suspense>
    );
}
