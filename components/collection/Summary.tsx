"use client";

import type { LucideIcon } from "lucide-react";
import { ChevronDown, CircleCheck, Coins, Copy, Eye } from "lucide-react";
import { Collapsible } from "radix-ui";
import type { ReactNode } from "react";
import { useId } from "react";

import { ProgressBar } from "@/components/collection/ProgressBar";
import { TypeBadge } from "@/components/TypeBadge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { collectionStore, useCollection } from "@/hooks/useCollection";
import { useI18n } from "@/hooks/useI18n";
import { usePersistentStore } from "@/hooks/usePersistentStore";
import { formatCount, typeName } from "@/lib/format";
import {
    percent,
    progressByGeneration,
    progressByType,
    progressOf,
    type ProgressRow,
    type TrackEntry,
} from "@/lib/progress";

interface SummaryProps {
    entries: readonly TrackEntry[];
}

interface MeterProps {
    icon: LucideIcon;
    title: string;
    note?: string;
    value: number;
    total: number;
    ready: boolean;
}

interface RowProps {
    label: ReactNode;
    name: string;
    row: ProgressRow;
}

/**
 * Big progress block for one quantity: icon, count, percentage and a bar.
 *
 * @param icon - Lucide icon of the quantity
 * @param title - Name of the quantity, for example "Captures"
 * @param note - Small clarification under the title
 * @param value - Number reached
 * @param total - Number to reach
 * @param ready - False while the saved collection is not read, the count shows a placeholder
 */
function Meter({ icon: Icon, title, note, value, total, ready }: MeterProps) {
    const i18n = useI18n();
    const share = percent(value, total);

    return (
        <div className="grid content-start gap-2 rounded-2xl border bg-card p-3 shadow-card sm:p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <Icon aria-hidden="true" className="size-5 text-primary-text" />
                <h3>{title}</h3>
            </div>
            <p className="text-2xl leading-none font-extrabold tabular-nums sm:text-3xl">
                {ready ? formatCount(value, i18n.lang) : "…"}
                <span className="block pt-1 text-sm font-semibold text-muted-foreground">
                    {i18n.t("collection.of", { total })}
                </span>
            </p>
            <ProgressBar
                label={title}
                value={ready ? value : 0}
                total={total}
                valueText={i18n.t("collection.valueText", { value, total, percent: share })}
            />
            <p className="text-sm text-muted-foreground">
                {ready ? i18n.t("collection.percent", { percent: share }) : "…"}
                {note ? `, ${note}` : null}
            </p>
        </div>
    );
}

/**
 * One line of a breakdown: a label, the counts as text and the bar.
 *
 * @param label - Visible label, text or a badge
 * @param name - Plain text name of the line, used for the bar name
 * @param row - Total, seen and caught counts of the line
 */
function Row({ label, name, row }: RowProps) {
    const i18n = useI18n();
    const number = formatCount(row.caught, i18n.lang);
    const caught = i18n.t("counts.caught", { count: row.caught });
    const seen = i18n.t("counts.seen", { count: row.seen });

    return (
        <li className="grid gap-1.5 rounded-xl border bg-card px-3 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="font-semibold">{label}</span>
                <span className="text-sm text-muted-foreground tabular-nums">
                    {i18n.rich("collection.row", {
                        caught: (
                            <>
                                <span className="font-bold text-foreground">{number}</span>
                                {caught.slice(number.length)}
                            </>
                        ),
                        seen,
                        total: formatCount(row.total, i18n.lang),
                    })}
                </span>
            </div>
            <ProgressBar
                label={name}
                value={row.caught}
                under={row.seen}
                total={row.total}
                valueText={i18n.t("collection.rowValue", { caught, seen, total: row.total })}
                className="h-2.5"
            />
        </li>
    );
}

/**
 * Progress summary of the collection: caught and seen totals, then a breakdown by generation or type.
 *
 * Everything is text first, the bars only echo the numbers. The seen count includes the caught
 * Pokemon, as in the rest of the app. The breakdown sits in tabs of 44 px or more so a phone shows
 * one list at a time.
 *
 * @param entries - Every Pokemon of the tracker with its types and generation
 */
export function Summary({ entries }: SummaryProps) {
    const collection = useCollection();
    const i18n = useI18n();
    const titleId = useId();

    const state = usePersistentStore(collectionStore);
    const totals = progressOf(entries, state);
    const ready = collection.ready;

    return (
        <section aria-labelledby={titleId} className="grid gap-4">
            <h2 id={titleId} className="text-xl font-bold">
                {i18n.t("collection.progress")}
            </h2>
            <div className="grid grid-cols-2 gap-3 max-[18rem]:grid-cols-1">
                <Meter
                    icon={CircleCheck}
                    title={i18n.t("collection.statuses.caught")}
                    value={totals.caught}
                    total={totals.total}
                    ready={ready}
                />
                <Meter
                    icon={Eye}
                    title={i18n.t("collection.statuses.seen")}
                    note={i18n.t("collection.includingCaught")}
                    value={totals.seen}
                    total={totals.total}
                    ready={ready}
                />
            </div>
            <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold">
                <span className="inline-flex items-center gap-1.5">
                    <Copy aria-hidden="true" className="size-4 text-primary-text" />
                    {ready ? i18n.t("collection.total", { count: collection.counts.copies }) : "…"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <Coins aria-hidden="true" className="size-4 text-primary-text" />
                    {ready ? i18n.t("counts.coins", { count: collection.coins }) : "…"}
                </span>
            </p>
            <Collapsible.Root className="rounded-2xl border bg-card shadow-card">
                <Collapsible.Trigger className="group press flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-2xl px-4 text-left font-bold hover:bg-secondary active:bg-secondary-press max-[22rem]:text-sm">
                    {i18n.t("collection.details")}
                    <ChevronDown
                        aria-hidden="true"
                        className="size-5 shrink-0 transition-[rotate] duration-300 group-data-[state=open]:rotate-180"
                    />
                </Collapsible.Trigger>
                <Collapsible.Content className="overflow-hidden duration-300 ease-dex data-[state=closed]:animate-collapsible-up data-[state=closed]:fill-mode-forwards data-[state=open]:animate-collapsible-down">
                    <div className="px-3 pt-2 pb-3">
                        <Tabs defaultValue="generation">
                            <TabsList className="h-auto w-full flex-wrap">
                                <TabsTrigger value="generation" className="whitespace-normal">
                                    {i18n.t("collection.byGeneration")}
                                </TabsTrigger>
                                <TabsTrigger value="type" className="whitespace-normal">
                                    {i18n.t("collection.byType")}
                                </TabsTrigger>
                            </TabsList>
                            <TabsContent value="generation" className="pt-2">
                                <ul className="grid gap-2 lg:grid-cols-2">
                                    {progressByGeneration(entries, state).map((row) => (
                                        <Row
                                            key={row.generation}
                                            label={i18n.t("collection.generationRegion", {
                                                id: row.generation,
                                                region: i18n.t(`regions.${row.generation}`),
                                            })}
                                            name={i18n.t("collection.generationName", {
                                                id: row.generation,
                                            })}
                                            row={row}
                                        />
                                    ))}
                                </ul>
                            </TabsContent>
                            <TabsContent value="type" className="pt-2">
                                <ul className="grid gap-2 lg:grid-cols-2">
                                    {progressByType(entries, state).map((row) => (
                                        <Row
                                            key={row.type}
                                            label={<TypeBadge type={row.type} />}
                                            name={i18n.t("collection.typeName", {
                                                type: typeName(row.type, i18n),
                                            })}
                                            row={row}
                                        />
                                    ))}
                                </ul>
                            </TabsContent>
                        </Tabs>
                    </div>
                </Collapsible.Content>
            </Collapsible.Root>
        </section>
    );
}
