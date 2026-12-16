"use client";

import type { ReactNode } from "react";

import { Coverage } from "@/components/team/Coverage";
import { DefenseTable } from "@/components/team/DefenseTable";
import { StatsPanel } from "@/components/team/StatsPanel";
import { Verdict } from "@/components/team/Verdict";
import { useI18n } from "@/hooks/useI18n";
import type { TeamAnalysis as Analysis } from "@/lib/coverage";

interface TeamAnalysisProps {
    analysis: Analysis;
}

interface PanelProps {
    title: string;
    children: ReactNode;
}

/**
 * Titled card of the analysis, an h3 followed by its content.
 *
 * @param title - Heading of the panel
 * @param children - Panel content
 */
function Panel({ title, children }: PanelProps) {
    return (
        <section className="grid content-start gap-3 rounded-2xl border bg-card p-4 shadow-card max-[14rem]:p-2">
            <h3 className="text-lg font-bold max-[14rem]:text-sm">{title}</h3>
            {children}
        </section>
    );
}

/**
 * The team analysis block: verdict, defensive table, offensive coverage and average stats.
 *
 * Everything is computed by lib/coverage.ts. Panels stack on a phone and go two by two on a wide
 * screen, the defensive table spanning the full height of its column.
 *
 * @param analysis - Result of analyzeTeam for the displayed team
 */
export function TeamAnalysis({ analysis }: TeamAnalysisProps) {
    const i18n = useI18n();
    return (
        <section aria-labelledby="team-analysis-title" className="grid gap-3">
            <h2 id="team-analysis-title" className="px-1 text-xl font-bold">
                {i18n.t("team.analysis")}
            </h2>
            <div className="grid gap-3 lg:grid-cols-2">
                <div className="grid content-start gap-3">
                    <Panel title={i18n.t("team.verdict")}>
                        <Verdict verdict={analysis.verdict} />
                    </Panel>
                    <Panel title={i18n.t("team.coverage")}>
                        <Coverage covered={analysis.covered} missing={analysis.uncovered} />
                    </Panel>
                    <Panel title={i18n.t("team.averageStats")}>
                        <StatsPanel stats={analysis.stats} count={analysis.count} />
                    </Panel>
                </div>
                <Panel title={i18n.t("team.defense")}>
                    <DefenseTable rows={analysis.defense} dangerTypes={analysis.dangerTypes} />
                </Panel>
            </div>
        </section>
    );
}
