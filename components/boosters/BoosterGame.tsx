"use client";

import {
    ArrowRight,
    CircleAlert,
    Coins,
    FastForward,
    ListChecks,
    LoaderCircle,
    Package,
    SkipForward,
} from "lucide-react";
import Link from "next/link";
import {
    type KeyboardEvent,
    useCallback,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
} from "react";

import { CardDeck } from "@/components/boosters/CardDeck";
import { DropRates } from "@/components/boosters/DropRates";
import { PackArt } from "@/components/boosters/PackArt";
import { PackSummary } from "@/components/boosters/PackSummary";
import { Button } from "@/components/ui/button";
import { type BoosterOpening, useBoosters } from "@/hooks/useBoosters";
import { useCollection } from "@/hooks/useCollection";
import { useI18n } from "@/hooks/useI18n";
import { useSettings } from "@/hooks/useSettings";
import type { ApiErrorCode } from "@/lib/api";
import {
    type BoosterEntry,
    cardAnnouncement,
    groupPool,
    type OpenedCard,
    PACK_SIZE,
    PITY_LIMIT,
    summaryText,
} from "@/lib/boosters";
import { artworkUrl, BOOSTER_PRICE, DAILY_COINS } from "@/lib/constants";
import { errorKey } from "@/lib/errors";
import type { MessageKey, Sentence } from "@/lib/i18n";
import { LOCK_MS, OPENING_MS, PENDING_MS, SUMMARY_LOCK_MS } from "@/lib/opening";
import { cn } from "@/lib/utils";

// Below 352 px the two buttons of an opening stay on one row: smaller text, no icon
const COMPACT =
    "max-[22rem]:text-sm max-[22rem]:has-[>svg]:px-2 max-[22rem]:[&>svg]:hidden" as const;

type Phase = "idle" | "pending" | "tearing" | "burst" | "reveal" | "summary";

interface BoosterGameProps {
    entries: BoosterEntry[];
}

/**
 * The booster pack opening game: tear the pack, watch the cards dealt, turn them one by one, then the summary.
 *
 * The pack can be torn by dragging its strip, and the primary button does the same, so no gesture
 * is needed. The button stays in the same spot of a sticky bar above the tab bar and keeps keyboard
 * focus from one step to the next: open, skip the animation, next card, summary, open another pack.
 * A second button jumps to the summary at any time: with large text on a phone it sits under the
 * cards, so that the bar keeps one button and covers less of them. A card turned while the stage is
 * scrolled past brings the stage back. A held key does not repeat, and presses are ignored for a
 * short while after each step, so no pack is bought by accident and the card flashes stay under
 * three a second. The pack is paid, drawn and stored at the moment of opening, the animation is
 * only a presentation. Between the press and the answer of the draw the pack waits, in a "pending"
 * phase that a server draw will make visible. With reduced motion the tear and the deal are
 * skipped, the cards show face up at once, the rarity staying written in words. Every step is
 * announced in a polite live region, for example card 2 of 5 with its name, rarity and new or
 * duplicate status. The region keeps what to say rather than the words, so it follows the language
 * on screen. When the balance is too low the button stays focusable but says so, and a link leads
 * to the games page.
 *
 * @param entries - Every Pokemon with its rarity, built on the server, the pool the packs draw from
 */
export function BoosterGame({ entries }: BoosterGameProps) {
    const pool = useMemo(() => groupPool(entries), [entries]);
    const { coins, counts, dailyAvailable } = useCollection();
    const { open, canAfford, ready, state } = useBoosters();
    const { prefersReducedMotion } = useSettings();
    const i18n = useI18n();

    const [phase, setPhase] = useState<Phase>("idle");
    const [opening, setOpening] = useState<BoosterOpening | null>(null);
    const [index, setIndex] = useState(0);
    const [announcement, setAnnouncement] = useState<Sentence | null>(null);

    const stageRef = useRef<HTMLElement>(null);
    const primaryRef = useRef<HTMLButtonElement>(null);
    const unlockAt = useRef(0);
    const messageId = useId();
    const [slow, setSlow] = useState(false);
    const [failure, setFailure] = useState<MessageKey | null>(null);

    const animate = !prefersReducedMotion;
    const cards = useMemo(() => opening?.cards ?? [], [opening]);
    const lastIndex = cards.length - 1;
    const insufficient = ready && !canAfford;
    const waiting = phase === "idle" || phase === "summary";
    const opened = phase === "tearing" || phase === "burst" || phase === "reveal";
    const skippable = phase === "tearing" || phase === "burst";
    const pending = phase === "pending";
    const sealed = phase === "idle" || pending || phase === "tearing";
    const drawing = pending && slow;
    const missing = Math.max(0, BOOSTER_PRICE - coins);
    const missingText = i18n.t("boosters.missing", { coins: missing });
    const hintOf = useCallback<Sentence>(
        (current) =>
            dailyAvailable
                ? current.t("boosters.dailyHint", { coins: DAILY_COINS })
                : current.t("boosters.earnHint"),
        [dailyAvailable],
    );
    const hint = hintOf(i18n);

    const announce = useCallback((sentence: Sentence) => setAnnouncement(() => sentence), []);

    const showCard = useCallback(
        (list: OpenedCard[], position: number) => {
            setPhase("reveal");
            setIndex(position);
            const card = list[position];

            announce((current) =>
                cardAnnouncement(position + 1, list.length, card, card.isNew, current),
            );
        },
        [announce],
    );

    const finish = useCallback(() => {
        const fresh = cards.filter((card) => card.isNew).length;
        const short = coins < BOOSTER_PRICE;

        unlockAt.current = performance.now() + SUMMARY_LOCK_MS;
        setPhase("summary");
        primaryRef.current?.focus({ preventScroll: true });
        announce((current) => {
            const summary = summaryText(fresh, cards.length - fresh, current);

            return current.t(short ? "boosters.openedShort" : "boosters.opened", { summary });
        });
    }, [cards, coins, announce]);

    const startPack = useCallback(async () => {
        setPhase("pending");
        setFailure(null);
        announce((current) => current.t("boosters.opening"));

        let refusal: MessageKey = "boosters.failed";

        const result = await open(pool).catch((error: unknown) => {
            const code = error instanceof Error ? (error.cause as ApiErrorCode) : undefined;

            if (code) refusal = errorKey(code, "booster");

            return null;
        });

        if (!result) {
            setPhase("idle");
            announce((current) => current.t(refusal));
            setFailure(refusal);

            return;
        }

        result.cards.forEach(({ entry }) => {
            const image = new Image();

            image.src = artworkUrl(entry.id);
        });

        unlockAt.current = performance.now() + LOCK_MS;
        setOpening(result);
        setIndex(0);

        if (animate) setPhase("tearing");
        else showCard(result.cards, 0);
    }, [open, pool, animate, showCard, announce]);

    const handleOpen = useCallback((): boolean => {
        if (!ready) return false;

        if (!canAfford) {
            announce((current) => {
                const text = current.t("boosters.missing", { coins: missing });

                return `${text} ${hintOf(current)}`;
            });

            return false;
        }

        startPack();

        return true;
    }, [ready, canAfford, missing, hintOf, announce, startPack]);

    const advance = useCallback(() => {
        if (performance.now() < unlockAt.current) return;

        unlockAt.current = performance.now() + LOCK_MS;

        if (index < lastIndex) showCard(cards, index + 1);
        else finish();
    }, [index, lastIndex, showCard, cards, finish]);

    const handlePrimary = () => {
        if (phase === "reveal") {
            advance();

            return;
        }

        if (pending || performance.now() < unlockAt.current) return;

        if (skippable) {
            unlockAt.current = performance.now() + LOCK_MS;
            showCard(cards, 0);
        } else {
            handleOpen();
        }
    };

    const ignoreRepeat = (event: KeyboardEvent) => {
        if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
    };

    useEffect(() => {
        if (!pending) return;

        const timer = window.setTimeout(() => setSlow(true), PENDING_MS);

        return () => {
            window.clearTimeout(timer);
            setSlow(false);
        };
    }, [pending]);

    useEffect(() => {
        if (!opening || (phase !== "tearing" && phase !== "burst")) return;

        const timer = window.setTimeout(
            () => {
                if (phase === "tearing") setPhase("burst");
                else showCard(opening.cards, 0);
            },
            phase === "tearing" ? OPENING_MS.tear : OPENING_MS.deal,
        );

        return () => window.clearTimeout(timer);
    }, [phase, opening, showCard]);

    useEffect(() => {
        const stage = stageRef.current;

        if (stage && phase === "reveal" && stage.getBoundingClientRect().top < 0) {
            stage.scrollIntoView({ block: "start" });
        }
    }, [index, phase]);

    useEffect(() => {
        const stage = stageRef.current;

        if (!stage || phase === "idle") return;

        const box = stage.getBoundingClientRect();

        if (phase === "summary" || box.top < 0 || box.bottom > window.innerHeight - 160) {
            stage.scrollIntoView({ block: "start" });
        }
    }, [phase]);

    const lastCard = index >= lastIndex;

    let label: MessageKey = "boosters.open";
    let Icon = Package;

    if (drawing) {
        label = "boosters.drawing";
        Icon = LoaderCircle;
    } else if (pending || skippable) {
        label = "boosters.skip";
        Icon = SkipForward;
    } else if (phase === "reveal") {
        label = lastCard ? "boosters.summaryButton" : "boosters.nextCard";
        Icon = lastCard ? ListChecks : ArrowRight;
    } else if (phase === "summary") {
        label = "boosters.another";
    }

    let heading = i18n.t("boosters.yours");

    if (phase === "reveal") {
        heading = i18n.t("boosters.card", { position: index + 1, total: cards.length });
    } else if (phase === "summary") {
        heading = i18n.t("boosters.done");
    }

    return (
        <div className="game-surface grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-5">
            <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
                {announcement?.(i18n)}
            </div>
            <section
                ref={stageRef}
                aria-labelledby="booster-stage"
                className="grid scroll-mt-4 grid-cols-[minmax(0,1fr)] gap-3 rounded-3xl border bg-card p-3 shadow-card max-[18rem]:p-[6px] sm:p-4"
            >
                <h2 id="booster-stage" className="px-1 text-xl font-extrabold">
                    {heading}
                </h2>
                {phase !== "summary" ? (
                    <div
                        className={cn(
                            "booster-arena relative grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-2 overflow-hidden rounded-2xl p-3 max-[18rem]:p-[4px]",
                            sealed
                                ? "min-h-[clamp(21rem,calc(100dvh-27rem),30rem)]"
                                : "min-h-[clamp(21rem,58dvh,30rem)]",
                            "lg:min-h-[clamp(21rem,calc(100dvh-22rem),36rem)]",
                        )}
                    >
                        {skippable ? (
                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute top-1/2 left-1/2 aspect-square w-full -translate-1/2 text-[#ffd66e]"
                            >
                                <span className="pack-pulse absolute inset-[12%]" />
                                <span className="pack-pulse absolute inset-[12%] [--late:420ms]" />
                                <span className="pack-pulse absolute inset-[12%] [--late:840ms]" />
                            </span>
                        ) : null}
                        <div className="relative flex min-h-6 items-center justify-center gap-2">
                            {phase === "idle" && !insufficient ? (
                                <p className="text-center text-sm font-medium text-balance">
                                    {i18n.t("boosters.swipe")}
                                </p>
                            ) : null}
                            {phase === "reveal"
                                ? cards.map((card, position) => (
                                      <span
                                          key={card.entry.id}
                                          aria-hidden="true"
                                          data-seen={position <= index ? "" : undefined}
                                          className={cn(
                                              "deck-dot size-3 rounded-full transition-[scale] duration-200",
                                              position === index && "scale-130",
                                          )}
                                      />
                                  ))
                                : null}
                        </div>
                        <div className="grid grid-cols-[minmax(0,1fr)] place-items-center *:col-start-1 *:row-start-1">
                            {sealed || phase === "burst" ? (
                                <div
                                    className={cn(
                                        "w-full",
                                        phase === "idle" && "enter",
                                        pending && animate && "pack-wait",
                                        phase === "tearing" && "pack-charge",
                                        phase === "burst" && "pack-drop pointer-events-none z-10",
                                        insufficient && phase === "idle" && "opacity-70",
                                    )}
                                >
                                    <PackArt
                                        torn={phase === "tearing" || phase === "burst"}
                                        pending={pending}
                                        onTear={handleOpen}
                                    />
                                </div>
                            ) : null}
                            {(phase === "burst" || phase === "reveal") && cards.length > 0 ? (
                                <CardDeck
                                    cards={cards}
                                    index={index}
                                    dealing={phase === "burst"}
                                    animate={animate}
                                    onSwipe={advance}
                                />
                            ) : null}
                        </div>
                        {phase === "burst" ? (
                            <span
                                aria-hidden="true"
                                className="arena-flash pointer-events-none absolute inset-0 z-30"
                            />
                        ) : null}
                    </div>
                ) : (
                    <PackSummary
                        cards={cards}
                        caught={counts.caught}
                        total={counts.total}
                        animate={animate}
                    />
                )}
                {opened ? (
                    <Button
                        variant="outline"
                        onClick={finish}
                        className="hidden min-h-[44px] max-[18rem]:inline-flex"
                    >
                        {i18n.t("boosters.revealAll")}
                    </Button>
                ) : null}
                {phase === "idle" && failure ? (
                    <p className="flex items-start gap-2 rounded-2xl border-2 border-destructive-text bg-card p-3 text-sm font-medium max-[14rem]:flex-col max-[14rem]:p-2">
                        <CircleAlert
                            className="mt-0.5 size-5 shrink-0 text-destructive-text"
                            aria-hidden="true"
                        />
                        <span>{i18n.t(failure)}</span>
                    </p>
                ) : null}
                {waiting && insufficient ? (
                    <p className="flex items-start gap-2 rounded-2xl border-2 border-warning bg-card p-3 text-sm font-medium max-[14rem]:flex-col max-[14rem]:p-2">
                        <CircleAlert
                            className="mt-0.5 size-5 shrink-0 text-warning"
                            aria-hidden="true"
                        />
                        <span>{hint}</span>
                    </p>
                ) : null}
            </section>
            <div className="contents lg:sticky lg:top-4 lg:grid lg:content-start lg:gap-4">
                <div
                    data-bar=""
                    onKeyDown={ignoreRepeat}
                    className={cn(
                        "sticky bottom-dock z-20 flex flex-wrap gap-2 rounded-2xl border-2 bg-card p-2 shadow-lift max-[18rem]:p-[6px] lg:static lg:flex-col lg:flex-nowrap",
                        waiting && insufficient && "max-[18rem]:static",
                    )}
                >
                    {waiting && insufficient ? (
                        <p
                            id={messageId}
                            className="basis-full px-2 pt-1 text-sm font-semibold lg:basis-auto"
                        >
                            {missingText}
                        </p>
                    ) : null}
                    <Button
                        ref={primaryRef}
                        size="lg"
                        onClick={handlePrimary}
                        disabled={!ready}
                        aria-disabled={drawing || (waiting && insufficient) || undefined}
                        aria-describedby={waiting && insufficient ? messageId : undefined}
                        aria-label={
                            label === "boosters.skip" ? i18n.t("boosters.skipLabel") : undefined
                        }
                        className={cn(
                            "min-h-16 min-w-0 shrink grow has-[>svg]:px-3 max-[18rem]:min-h-[56px] aria-disabled:opacity-60 lg:grow-0",
                            opened && COMPACT,
                        )}
                    >
                        <Icon
                            aria-hidden="true"
                            className={drawing ? "motion-safe:animate-spin" : undefined}
                        />
                        <span className="grid text-left leading-tight">
                            <span>{i18n.t(label)}</span>
                            {waiting ? (
                                <span className="text-xs font-medium">
                                    {i18n.t("boosters.price", { price: BOOSTER_PRICE })}
                                </span>
                            ) : null}
                        </span>
                    </Button>
                    {opened ? (
                        <Button
                            variant="outline"
                            onClick={finish}
                            className={cn(
                                "min-h-16 min-w-0 shrink grow has-[>svg]:px-3 max-[18rem]:hidden lg:grow-0",
                                COMPACT,
                            )}
                        >
                            <FastForward aria-hidden="true" />
                            {i18n.t("boosters.revealAll")}
                        </Button>
                    ) : null}
                    {waiting && insufficient ? (
                        <Button
                            asChild
                            size="lg"
                            variant="outline"
                            className="min-h-16 min-w-0 shrink grow lg:grow-0"
                        >
                            <Link href="/jeux/">
                                <Coins aria-hidden="true" />
                                {i18n.t(
                                    dailyAvailable ? "boosters.claimMine" : "common.backToGames",
                                )}
                            </Link>
                        </Button>
                    ) : null}
                </div>
                <p className="mx-auto max-w-prose px-1 text-center text-sm text-muted-foreground lg:text-left">
                    {i18n.t("boosters.contents", { size: PACK_SIZE, price: BOOSTER_PRICE })}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-1">
                    <DropRates pool={pool} state={state} total={entries.length} />
                    {ready ? (
                        <p className="text-sm text-muted-foreground">
                            {i18n.t("boosters.luck", {
                                count: Math.min(state.sinceRare, PITY_LIMIT - 1),
                                limit: PITY_LIMIT - 1,
                            })}
                        </p>
                    ) : null}
                </div>
            </div>
        </div>
    );
}
