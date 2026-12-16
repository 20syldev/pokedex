"use client";

import { Info } from "lucide-react";

import { RarityBadge } from "@/components/boosters/RarityBadge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { useI18n } from "@/hooks/useI18n";
import {
    type BoosterPool,
    type BoosterState,
    chanceOfAtLeast,
    formatPercent,
    HOLO_ODDS,
    PACK_SIZE,
    PITY_LIMIT,
    rarityShares,
} from "@/lib/boosters";
import { BOOSTER_PRICE, DAILY_COINS } from "@/lib/constants";
import { formatCount } from "@/lib/format";

interface DropRatesProps {
    pool: BoosterPool;
    state: BoosterState;
    total: number;
}

/**
 * Drop rates button and its dialog: every probability of the booster, written out plainly.
 *
 * The figures come from the same constants and the same exact formula the drawing code is tested
 * against, so the table cannot drift from the real odds. It also says what the guarantees are, that
 * the holographic variant changes nothing but the look, and that coins are virtual. Radix handles
 * the focus trap, Escape and the return of focus to the button.
 *
 * @param pool - Entries grouped by rarity, to count the Pokemon of each tier
 * @param state - Pity counter, to show where the player stands
 * @param total - Number of Pokemon in the pool
 */
export function DropRates({ pool, state, total }: DropRatesProps) {
    const i18n = useI18n();
    const shares = rarityShares(pool);
    const limit = PITY_LIMIT - 1;
    const percentOf = (share: number) => formatPercent(share, 1, i18n.lang);
    const counter = i18n.t("boosters.counter", {
        count: Math.min(state.sinceRare, limit),
        limit,
    });

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline" className="scroll-mb-32">
                    <Info aria-hidden="true" />
                    {i18n.t("boosters.rates")}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[calc(100%-1.5rem)] gap-5 p-5 sm:max-w-xl">
                <DialogHeader className="pr-10">
                    <DialogTitle className="text-xl leading-tight">
                        {i18n.t("boosters.rates")}
                    </DialogTitle>
                    <DialogDescription>{i18n.t("boosters.ratesIntro")}</DialogDescription>
                </DialogHeader>
                <table className="w-full border-collapse text-sm">
                    <caption className="pb-2 text-left font-semibold">
                        {i18n.t("boosters.ratesCaption")}
                    </caption>
                    <thead>
                        <tr className="border-b-2 text-left text-xs text-muted-foreground">
                            <th scope="col" className="py-2 pr-2 font-semibold">
                                {i18n.t("boosters.rarity")}
                            </th>
                            <th scope="col" className="px-2 py-2 text-right font-semibold">
                                {i18n.t("boosters.chance")}
                            </th>
                            <th scope="col" className="py-2 pl-2 text-right font-semibold">
                                {i18n.t("boosters.pokemon")}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {shares.map((share) => (
                            <tr
                                key={share.rarity}
                                className="border-b transition-colors hover:bg-muted"
                            >
                                <th scope="row" className="py-2 pr-2 text-left font-normal">
                                    <RarityBadge rarity={share.rarity} />
                                </th>
                                <td className="px-2 py-2 text-right font-bold tabular-nums">
                                    {percentOf(share.chance)}
                                </td>
                                <td className="py-2 pl-2 text-right tabular-nums">
                                    {formatCount(share.count, i18n.lang)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <ul className="grid list-disc gap-2 pl-5 text-sm marker:text-muted-foreground">
                    <li>{i18n.t("boosters.ruleContents", { size: PACK_SIZE, total })}</li>
                    <li>{i18n.t("boosters.ruleUncommon")}</li>
                    <li>
                        {i18n.rich("boosters.ruleOdds", {
                            rare: <strong>{percentOf(chanceOfAtLeast("rare"))}</strong>,
                            ultra: <strong>{percentOf(chanceOfAtLeast("ultra"))}</strong>,
                        })}
                    </li>
                    <li>
                        {i18n.rich("boosters.rulePity", {
                            limit,
                            counter: <strong>{counter}</strong>,
                        })}
                    </li>
                    <li>{i18n.t("boosters.ruleHolo", { odds: HOLO_ODDS })}</li>
                    <li>{i18n.t("boosters.ruleCollection")}</li>
                    <li>
                        {i18n.t("boosters.rulePrice", { price: BOOSTER_PRICE, daily: DAILY_COINS })}
                    </li>
                </ul>
            </DialogContent>
        </Dialog>
    );
}
