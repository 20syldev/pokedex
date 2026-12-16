import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { DocumentTitle } from "@/components/DocumentTitle";
import { EmptyState } from "@/components/EmptyState";
import { PageShell } from "@/components/PageShell";
import { Text } from "@/components/Text";
import { Button } from "@/components/ui/button";
import { FRENCH } from "@/lib/i18n";

export const metadata: Metadata = { title: FRENCH.t("pages.notFound.title") };

/**
 * Not found page in the Dex style, used for unknown routes and for ids outside the dataset.
 */
export default function NotFound() {
    return (
        <PageShell
            title={<Text id="pages.notFound.title" />}
            subtitle={<Text id="pages.notFound.subtitle" />}
        >
            <DocumentTitle id="pages.notFound.title" />
            <EmptyState
                icon={SearchX}
                title={<Text id="pages.notFound.heading" />}
                description={<Text id="pages.notFound.text" />}
                action={
                    <Button asChild size="lg">
                        <Link href="/">
                            <Text id="common.backToDex" />
                        </Link>
                    </Button>
                }
            />
        </PageShell>
    );
}
