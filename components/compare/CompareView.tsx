"use client";

import { GitCompareArrows } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { CompareSlot } from "@/components/compare/CompareSlot";
import { PokemonPicker } from "@/components/compare/PokemonPicker";
import { SERIES, SLOT_KEYS } from "@/components/compare/series";
import { StatsRadar } from "@/components/compare/StatsRadar";
import { StatsTable } from "@/components/compare/StatsTable";
import { DocumentTitle } from "@/components/DocumentTitle";
import { PageShell } from "@/components/PageShell";
import { ActionBar } from "@/components/team/ActionBar";
import { ShareButton } from "@/components/team/ShareButton";
import { useI18n } from "@/hooks/useI18n";
import { compareVerdict } from "@/lib/compare";
import { getById } from "@/lib/pokemon";
import { buildShareUrl, parseId } from "@/lib/share";
import type { Pokemon } from "@/types/pokemon";

/**
 * Comparison page content: up to three slots, a one-line verdict, a radar chart and the stat table.
 *
 * The chosen Pokemon live in the query string (?a=6&b=9&c=3), so the page URL is the share link
 * and the back button works. Choosing goes through a search dialog. Below two Pokemon the page
 * only invites to choose. Reading the query string needs the client, hence the Suspense boundary
 * in the page.
 */
export function CompareView() {
    const searchParams = useSearchParams();
    const pathname = usePathname();
    const router = useRouter();
    const i18n = useI18n();
    const [pickerSlot, setPickerSlot] = useState<number | null>(null);
    const pendingFocus = useRef<string | null>(null);
    const rawA = searchParams.get("a");
    const rawB = searchParams.get("b");
    const rawC = searchParams.get("c");

    const chosen = useMemo(() => [rawA, rawB, rawC].map((raw) => parseId(raw)), [rawA, rawB, rawC]);
    const pokemon = useMemo(
        () =>
            chosen.map((id) => {
                const found = id === undefined ? undefined : getById(id);

                return found ? i18n.pokemon(found) : undefined;
            }),
        [chosen, i18n],
    );
    const entries = useMemo(
        () => pokemon.filter((item): item is Pokemon => item !== undefined),
        [pokemon],
    );
    const slots = useMemo(() => pokemon.flatMap((item, index) => (item ? [index] : [])), [pokemon]);
    const taken = useMemo(() => entries.map((entry) => entry.id), [entries]);
    const ready = entries.length >= 2;

    useEffect(() => {
        if (!pendingFocus.current) return;

        const target = document.getElementById(pendingFocus.current);

        if (target && pickerSlot === null) {
            target.focus();
            pendingFocus.current = null;
        }
    }, [chosen, pickerSlot]);

    const openPicker = (slot: number) => {
        pendingFocus.current = `compare-${pokemon[slot] ? "change" : "pick"}-${slot}`;
        setPickerSlot(slot);
    };

    const update = (slot: number, id: number | undefined) => {
        const params = new URLSearchParams();

        SLOT_KEYS.forEach((key, index) => {
            const value = index === slot ? id : chosen[index];

            if (value !== undefined) params.set(key, String(value));
        });

        const query = params.toString();

        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    };

    const getUrl = () =>
        buildShareUrl(
            window.location.href,
            Object.fromEntries(SLOT_KEYS.map((key, index) => [key, chosen[index]?.toString()])),
        );

    return (
        <PageShell
            title={i18n.t("pages.compare.title")}
            subtitle={i18n.t("compare.subtitle")}
            className={ready ? "max-lg:pb-28 max-lg:**:scroll-mb-24" : undefined}
        >
            <DocumentTitle id="pages.compare.title" />
            <section aria-labelledby="compare-slots-title" className="grid gap-3">
                <h2 id="compare-slots-title" className="px-1 text-xl font-bold">
                    {i18n.t("compare.slots")}
                </h2>
                <ul className="grid gap-3 lg:grid-cols-3">
                    {SERIES.map((series, slot) => (
                        <CompareSlot
                            key={series.letter}
                            slot={slot}
                            pokemon={pokemon[slot]}
                            optional={slot === 2}
                            onPick={() => openPicker(slot)}
                            onClear={() => {
                                pendingFocus.current = `compare-pick-${slot}`;
                                update(slot, undefined);
                            }}
                        />
                    ))}
                </ul>
            </section>
            <PokemonPicker
                open={pickerSlot !== null}
                title={i18n.t("compare.pick", { letter: SERIES[pickerSlot ?? 0].letter })}
                excluded={taken}
                onOpenChange={(open) => {
                    if (!open) setPickerSlot(null);
                }}
                onSelect={(id) => {
                    if (pickerSlot === null) return;

                    pendingFocus.current = `compare-change-${pickerSlot}`;
                    update(pickerSlot, id);
                }}
                onCloseFocus={() => {
                    if (!pendingFocus.current) return;

                    const target = document.getElementById(pendingFocus.current);

                    if (target) {
                        target.focus();
                        pendingFocus.current = null;
                    }
                }}
            />
            {ready ? (
                <>
                    <ActionBar label={i18n.t("compare.actions")}>
                        <ShareButton
                            title={i18n.t("compare.shareTitle")}
                            text={compareVerdict(entries, i18n)}
                            getUrl={getUrl}
                        />
                    </ActionBar>
                    <section
                        aria-labelledby="compare-verdict-title"
                        className="grid gap-2 rounded-2xl border bg-card p-4 shadow-card"
                    >
                        <h2 id="compare-verdict-title" className="text-xl font-bold">
                            {i18n.t("compare.verdict")}
                        </h2>
                        <p className="text-base font-medium">{compareVerdict(entries, i18n)}</p>
                    </section>
                    <section
                        aria-labelledby="compare-stats-title"
                        className="grid gap-4 rounded-2xl border bg-card p-4 shadow-card lg:grid-cols-2 lg:items-start"
                    >
                        <h2 id="compare-stats-title" className="text-xl font-bold lg:col-span-2">
                            {i18n.t("compare.stats")}
                        </h2>
                        <StatsRadar entries={entries} slots={slots} />
                        <StatsTable entries={entries} slots={slots} />
                    </section>
                </>
            ) : (
                <section
                    aria-labelledby="compare-hint-title"
                    className="flex gap-3 rounded-2xl border bg-card p-4 max-[14rem]:flex-col max-[14rem]:p-3"
                >
                    <GitCompareArrows
                        className="mt-1 size-6 shrink-0 text-primary-text"
                        aria-hidden="true"
                    />
                    <div className="grid gap-1">
                        <h2
                            id="compare-hint-title"
                            className="text-lg font-bold max-[14rem]:text-sm"
                        >
                            {i18n.t("compare.hintTitle")}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            {i18n.t("compare.hintText")}
                        </p>
                    </div>
                </section>
            )}
        </PageShell>
    );
}
