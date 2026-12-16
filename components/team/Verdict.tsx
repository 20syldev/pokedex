"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";

import { useI18n } from "@/hooks/useI18n";
import type { Verdict as VerdictData } from "@/lib/coverage";

interface VerdictProps {
    verdict: VerdictData;
}

/**
 * Plain-language strengths and weaknesses of the team, two short lists with an icon on every line.
 *
 * @param verdict - Sentences generated from the analysis
 */
export function Verdict({ verdict }: VerdictProps) {
    const i18n = useI18n();
    return (
        <div className="grid gap-4 md:grid-cols-2">
            <div className="grid content-start gap-2">
                <h4 className="text-sm font-bold">{i18n.t("team.strengths")}</h4>
                <ul className="grid gap-2">
                    {verdict.strengths.map((sentence) => (
                        <li key={sentence} className="flex gap-2 text-sm">
                            <CircleCheck
                                className="mt-0.5 size-4 shrink-0 text-success"
                                aria-hidden="true"
                            />
                            <span>{sentence}</span>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="grid content-start gap-2">
                <h4 className="text-sm font-bold">{i18n.t("team.weaknesses")}</h4>
                <ul className="grid gap-2">
                    {verdict.weaknesses.map((sentence) => (
                        <li key={sentence} className="flex gap-2 text-sm">
                            <TriangleAlert
                                className="mt-0.5 size-4 shrink-0 text-warning"
                                aria-hidden="true"
                            />
                            <span>{sentence}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
