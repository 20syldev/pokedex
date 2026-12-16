import type { Metadata } from "next";

import { DocumentTitle } from "@/components/DocumentTitle";
import { PageShell } from "@/components/PageShell";
import { Policy } from "@/components/privacy/Policy";
import { Text } from "@/components/Text";
import { FRENCH } from "@/lib/i18n";

export const metadata: Metadata = {
    title: FRENCH.t("pages.privacy.title"),
    description: FRENCH.t("pages.privacy.description"),
};

/**
 * Privacy page: what the showcase keeps, in the browser and on the accounts server.
 *
 * From 640 px the screen is narrowed and centred, so that the title lines up with the content and
 * the text keeps a readable column, with room for the table of contents beside it from 1024 px.
 * Below 18 rem the long title takes a smaller size, so that it stays on one line.
 *
 * @returns The screen with its title and the policy
 */
export default function PrivacyPage() {
    return (
        <PageShell
            title={<Text id="pages.privacy.title" />}
            subtitle={<Text id="pages.privacy.subtitle" />}
            className="sm:grid-cols-[minmax(0,34rem)] sm:justify-center lg:grid-cols-[minmax(0,50.75rem)] max-[18rem]:[&_h1]:text-[length:min(1.25rem,10vw)]"
        >
            <DocumentTitle id="pages.privacy.title" />
            <Policy />
        </PageShell>
    );
}
