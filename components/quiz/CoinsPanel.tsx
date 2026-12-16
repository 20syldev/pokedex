"use client";

import { CircleCheck, Coins, Gift } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useAccount } from "@/hooks/useAccount";
import { useCollection } from "@/hooks/useCollection";
import { BOOSTER_PRICE, DAILY_COINS } from "@/lib/constants";
import { formatCount } from "@/lib/format";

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
    const [outcome, setOutcome] = useState({ owner: "", granted: 0, error: "" });
    const [claiming, setClaiming] = useState(false);

    const claim = async () => {
        if (!collection.dailyAvailable || claiming) return;

        setClaiming(true);

        const answer = await collection.claimDaily();

        setClaiming(false);
        setOutcome({
            owner: username,
            granted: answer.ok ? answer.granted : 0,
            error: answer.ok ? "" : answer.message,
        });
    };

    const granted = outcome.owner === username ? outcome.granted : 0;
    const error = outcome.owner === username ? outcome.error : "";

    const ready = collection.ready;
    const available = collection.dailyAvailable;
    const packs = Math.floor(DAILY_COINS / BOOSTER_PRICE);

    return (
        <section
            aria-labelledby="coins-title"
            className="grid gap-4 rounded-3xl border bg-card p-4 shadow-card sm:grid-cols-[1fr_auto] sm:items-center sm:p-5"
        >
            <div className="flex items-center gap-4">
                <span
                    aria-hidden="true"
                    className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground"
                >
                    <Coins className="size-7" />
                </span>
                <div>
                    <h2 id="coins-title" className="text-sm font-semibold text-muted-foreground">
                        Votre solde
                    </h2>
                    <p
                        key={ready ? collection.coins : "loading"}
                        className="pop origin-left text-3xl leading-tight font-extrabold tabular-nums"
                    >
                        {ready ? formatCount(collection.coins) : "…"}{" "}
                        <span className="text-base font-semibold">pièces</span>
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
                            ? `Récupérer ${formatCount(DAILY_COINS)} pièces`
                            : "Bonus du jour récupéré"}
                    </Button>
                ) : (
                    <span
                        aria-hidden="true"
                        className="h-13 w-full rounded-full bg-secondary sm:w-64"
                    />
                )}
                <p role="status" className="text-sm font-semibold text-success sm:text-right">
                    {granted > 0
                        ? `${formatCount(granted)} pièces ajoutées, de quoi ouvrir ${packs} boosters.`
                        : ""}
                </p>
                <p
                    role="alert"
                    className="text-sm font-semibold text-destructive-text sm:text-right"
                >
                    {error}
                </p>
            </div>
            <p className="text-sm text-muted-foreground sm:col-span-2">
                Le bonus du jour vaut {formatCount(DAILY_COINS)} pièces, soit {packs} boosters à{" "}
                {BOOSTER_PRICE} pièces. Il se renouvelle chaque jour à minuit,{" "}
                {username || resolving
                    ? "heure de Paris. Vos pièces sont gardées sur votre compte."
                    : "heure de votre appareil. Vos pièces sont gardées dans ce navigateur."}
            </p>
        </section>
    );
}
