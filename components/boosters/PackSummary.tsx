"use client";

import { LibraryBig, Undo2 } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";

import { BoosterCard } from "@/components/boosters/BoosterCard";
import { Tilt } from "@/components/boosters/Tilt";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";
import { type OpenedCard, rarityRank, summaryText } from "@/lib/boosters";
import { percent } from "@/lib/progress";

interface PackSummaryProps {
    cards: OpenedCard[];
    caught: number;
    total: number;
    animate: boolean;
}

/**
 * Summary of an opened pack: the five cards, how many are new, the collection progress and the exits.
 *
 * The progress bar is a decorative echo of the sentence above it, which gives the exact count and
 * percentage in text. The "open another pack" action lives in the sticky bar of the game, the two
 * links here lead to the collection and back to the games hub.
 *
 * @param cards - The five opened cards with their new or duplicate status
 * @param caught - Number of different Pokemon owned once the pack is added
 * @param total - Number of Pokemon in the dataset
 * @param animate - False when motion is reduced, the rare cards then stay still
 */
export function PackSummary({ cards, caught, total, animate }: PackSummaryProps) {
    const i18n = useI18n();
    const newCount = cards.filter((card) => card.isNew).length;
    const share = total > 0 ? caught / total : 0;

    return (
        <div className="grid gap-5">
            <p className="text-lg font-bold">
                {summaryText(newCount, cards.length - newCount, i18n)}
            </p>
            <ul className="enter-list grid grid-cols-2 max-[14rem]:grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {cards.map((card) => (
                    <li
                        key={card.entry.id}
                        className="min-w-0 max-sm:last:col-span-2 max-sm:last:w-[calc(50%-0.375rem)] max-sm:last:justify-self-center max-[14rem]:last:col-span-1 max-[14rem]:last:w-full"
                    >
                        <Tilt
                            enabled={
                                animate &&
                                (card.holo || rarityRank(card.entry.rarity) >= rarityRank("rare"))
                            }
                            className="h-full"
                        >
                            <BoosterCard card={card} size="compact" className="h-full" />
                        </Tilt>
                    </li>
                ))}
            </ul>
            <div className="grid gap-2 rounded-2xl border bg-card p-4">
                <p className="font-semibold">
                    {i18n.t("boosters.collection", {
                        caught,
                        total,
                        percent: percent(caught, total),
                    })}
                </p>
                <span
                    aria-hidden="true"
                    className="h-3 overflow-hidden rounded-full bg-secondary ring-1 ring-border ring-inset"
                >
                    <span
                        style={{ "--progress": `${share * 100}%` } as CSSProperties}
                        className="fill-in block h-full w-(--progress) min-w-1 rounded-full bg-primary-text"
                    />
                </span>
            </div>
            <div className="flex flex-wrap gap-3">
                <Button asChild variant="outline" className="grow scroll-mb-32 sm:grow-0">
                    <Link href="/collection/">
                        <LibraryBig aria-hidden="true" />
                        {i18n.t("boosters.viewCollection")}
                    </Link>
                </Button>
                <Button asChild variant="outline" className="grow scroll-mb-32 sm:grow-0">
                    <Link href="/jeux/">
                        <Undo2 aria-hidden="true" />
                        {i18n.t("common.backToGames")}
                    </Link>
                </Button>
            </div>
        </div>
    );
}
