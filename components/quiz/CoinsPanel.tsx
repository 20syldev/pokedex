"use client";

import { CircleCheck, Coins, Gift } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useAccount } from "@/hooks/useAccount";
import { useCollection } from "@/hooks/useCollection";
import { useI18n } from "@/hooks/useI18n";
import { BOOSTER_PRICE, DAILY_COINS } from "@/lib/constants";
import { errorKey } from "@/lib/errors";
import { formatCount } from "@/lib/format";
import type { MessageKey } from "@/lib/i18n";

interface Claim {
    owner: string;
    granted: number;
    error: MessageKey | null;
}

/**
 * Coin balance and the daily bonus claim of the games hub.
 *
 * Until the saved collection is read, the balance and the button show a neutral placeholder of the
 * same size, so nothing jumps. The claim button keeps its place after the click and turns into a
 * clearly worded done state with aria-disabled (it stays focusable, so keyboard focus is not lost).
 * The result is announced through a status region that is always in the page. The balance is not
 * live on purpose, the status sentence already says what happened. For a member the claim is made by
 * the server, whose refusal or silence is written in an alert region.
 */
export function CoinsPanel() {
    const collection = useCollection();
    const { username, resolving } = useAccount();
    const [outcome, setOutcome] = useState<Claim>({ owner: "", granted: 0, error: null });
    const i18n = useI18n();
    const [claiming, setClaiming] = useState(false);

    const claim = async () => {
        if (!collection.dailyAvailable || claiming) return;

        setClaiming(true);

        const answer = await collection.claimDaily();

        setClaiming(false);
        setOutcome({
            owner: username,
            granted: answer.ok ? answer.granted : 0,
            error: answer.ok ? null : errorKey(answer.code, "daily"),
        });
    };

    const granted = outcome.owner === username ? outcome.granted : 0;
    const error = outcome.owner === username ? outcome.error : null;

    const ready = collection.ready;
    const available = collection.dailyAvailable;
    const packs = Math.floor(DAILY_COINS / BOOSTER_PRICE);

    return (
        <section
            aria-labelledby="coins-title"
            className="grid gap-4 rounded-3xl border bg-card p-4 shadow-card max-[18rem]:p-[12px] sm:grid-cols-[1fr_auto] sm:items-center sm:p-5"
        >
            <div className="flex items-center gap-4 max-[18rem]:gap-[10px]">
                <span
                    aria-hidden="true"
                    className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground max-[18rem]:size-[44px]"
                >
                    <Coins className="size-7 max-[18rem]:size-[24px]" />
                </span>
                <div>
                    <h2 id="coins-title" className="text-sm font-semibold text-muted-foreground">
                        {i18n.t("coins.balance")}
                    </h2>
                    <p
                        key={ready ? collection.coins : "loading"}
                        className="pop origin-left text-3xl leading-tight font-extrabold tabular-nums"
                    >
                        {ready ? formatCount(collection.coins, i18n.lang) : "…"}{" "}
                        <span className="text-base font-semibold">
                            {i18n.t("counts.coinWord", { count: collection.coins })}
                        </span>
                    </p>
                </div>
            </div>
            <div className="grid gap-2 sm:justify-items-end">
                {ready ? (
                    <Button
                        size="lg"
                        variant={available ? "default" : "secondary"}
                        aria-disabled={!available || claiming}
                        onClick={claim}
                        className="w-full aria-disabled:pointer-events-none sm:w-auto"
                    >
                        {available ? (
                            <Gift aria-hidden="true" />
                        ) : (
                            <CircleCheck aria-hidden="true" className="text-success" />
                        )}
                        {available
                            ? i18n.t("coins.claim", { coins: DAILY_COINS })
                            : i18n.t("coins.claimed")}
                    </Button>
                ) : (
                    <span
                        aria-hidden="true"
                        className="h-13 w-full rounded-full bg-secondary sm:w-64"
                    />
                )}
                <p role="status" className="text-sm font-semibold text-success sm:text-right">
                    {granted > 0 ? i18n.t("coins.added", { coins: granted, packs }) : ""}
                </p>
                <p
                    role="alert"
                    className="text-sm font-semibold text-destructive-text sm:text-right"
                >
                    {error ? i18n.t(error) : ""}
                </p>
            </div>
            <p className="text-sm text-muted-foreground sm:col-span-2">
                {i18n.t("coins.rules", { coins: DAILY_COINS, packs, price: BOOSTER_PRICE })}
                {i18n.t(username || resolving ? "coins.account" : "coins.device")}
            </p>
        </section>
    );
}
