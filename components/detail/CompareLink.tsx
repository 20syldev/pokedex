"use client";

import { GitCompareArrows } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";
import type { Named } from "@/lib/i18n";

/**
 * Button that opens the comparison with the Pokemon of the page already chosen.
 *
 * @param id - National dex number
 * @param name - French name of the dataset
 */
export function CompareLink({ id, name }: Named) {
    const i18n = useI18n();

    return (
        <Button asChild variant="outline" size="lg" className="lg:justify-self-start">
            <Link href={{ pathname: "/comparer", query: { a: id } }} className="scroll-mb-28">
                <GitCompareArrows aria-hidden="true" />
                {i18n.t("detail.compare")}
                <span className="sr-only">
                    {i18n.t("detail.compareFrom", { name: i18n.name({ id, name }) })}
                </span>
            </Link>
        </Button>
    );
}
