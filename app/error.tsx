"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";

import { DocumentTitle } from "@/components/DocumentTitle";
import { EmptyState } from "@/components/EmptyState";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";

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
    const i18n = useI18n();
    return (
        <PageShell title={i18n.t("pages.error.title")} subtitle={i18n.t("pages.error.subtitle")}>
            <DocumentTitle id="pages.error.title" />
            <EmptyState
                icon={TriangleAlert}
                title={i18n.t("pages.error.heading")}
                description={i18n.t("pages.error.text")}
                action={
                    <>
                        <Button size="lg" onClick={reset}>
                            {i18n.t("common.retry")}
                        </Button>
                        <Button asChild size="lg" variant="outline">
                            <Link href="/">{i18n.t("common.backToDex")}</Link>
                        </Button>
                    </>
                }
            />
        </PageShell>
    );
}
