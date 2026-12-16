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
import { useSettings } from "@/hooks/useSettings";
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
import { formatCount } from "@/lib/format";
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
 * A second button jumps to the summary at any time. A held key does not repeat, and presses are
 * ignored for a short while after each step, so no pack is bought by accident and the card flashes
 * stay under three a second. The pack is paid, drawn and stored at the moment of opening, the
 * animation is only a presentation. Between the press and the answer of the draw the pack waits, in
 * a "pending" phase that a server draw will make visible. With reduced motion the tear and the deal are skipped, the
 * cards show face up at once, the rarity staying written in words. Every step is announced in a
 * polite live region, for example card 2 of 5 with its name, rarity and new or duplicate status.
 * When the balance is too low the button stays focusable but says so, and a link leads to the
 * games page.
 *
 * @param entries - Every Pokemon with its rarity, built on the server, the pool the packs draw from
 */
export function BoosterGame({ entries }: BoosterGameProps) {
    const pool = useMemo(() => groupPool(entries), [entries]);
    const { coins, counts, dailyAvailable } = useCollection();
    const { open, canAfford, ready, state } = useBoosters();
    const { prefersReducedMotion } = useSettings();

    const [phase, setPhase] = useState<Phase>("idle");
    const [opening, setOpening] = useState<BoosterOpening | null>(null);
    const [index, setIndex] = useState(0);
    const [announcement, setAnnouncement] = useState("");

    const stageRef = useRef<HTMLElement>(null);
    const primaryRef = useRef<HTMLButtonElement>(null);
    const unlockAt = useRef(0);
    const messageId = useId();
    const [slow, setSlow] = useState(false);
    const [failure, setFailure] = useState("");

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
    const missingText = `Il vous manque ${formatCount(missing)} pièces.`;
    const hint = dailyAvailable
        ? `Votre récompense du jour (${formatCount(DAILY_COINS)} pièces) vous attend sur la page Jeux.`
        : "Gagnez des pièces au quiz ou dans les hautes herbes, ou revenez demain pour la récompense du jour.";

    const showCard = useCallback((list: OpenedCard[], position: number) => {
        setPhase("reveal");
        setIndex(position);
        setAnnouncement(
            cardAnnouncement(position + 1, list.length, list[position], list[position].isNew),
        );
    }, []);

    const finish = useCallback(() => {
        const fresh = cards.filter((card) => card.isNew).length;

        unlockAt.current = performance.now() + SUMMARY_LOCK_MS;
        setPhase("summary");
        primaryRef.current?.focus({ preventScroll: true });
        setAnnouncement(
            `Booster ouvert : ${summaryText(fresh, cards.length - fresh)}.${
                coins < BOOSTER_PRICE ? " Pas assez de pièces pour un autre booster." : ""
            }`,
        );
    }, [cards, coins]);

    const startPack = useCallback(async () => {
        setPhase("pending");
        setFailure("");
        setAnnouncement("Ouverture du booster en cours");

        let message = "Le booster n’a pas pu être ouvert, réessayez.";

        const result = await open(pool).catch((error: unknown) => {
            if (error instanceof Error && error.message) message = error.message;

            return null;
        });

        if (!result) {
            setPhase("idle");
            setAnnouncement(message);
            setFailure(message);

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
    }, [open, pool, animate, showCard]);

    const handleOpen = useCallback((): boolean => {
        if (!ready) return false;

        if (!canAfford) {
            setAnnouncement(`${missingText} ${hint}`);

            return false;
        }

        startPack();

        return true;
    }, [ready, canAfford, missingText, hint, startPack]);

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

        if (!stage || phase === "idle") return;

        const box = stage.getBoundingClientRect();

        if (phase === "summary" || box.top < 0 || box.bottom > window.innerHeight - 160) {
            stage.scrollIntoView({ block: "start" });
        }
    }, [phase]);

    const lastCard = index >= lastIndex;

    let label = "Ouvrir le booster";
    let Icon = Package;

    if (drawing) {
        label = "Tirage en cours";
        Icon = LoaderCircle;
    } else if (pending || skippable) {
        label = "Passer";
        Icon = SkipForward;
    } else if (phase === "reveal") {
        label = lastCard ? "Voir le résumé" : "Carte suivante";
        Icon = lastCard ? ListChecks : ArrowRight;
    } else if (phase === "summary") {
        label = "Ouvrir un autre booster";
    }

    const heading =
        phase === "reveal"
            ? `Carte ${index + 1} sur ${cards.length}`
            : phase === "summary"
              ? "Booster ouvert"
              : "Votre booster";

    return (
        <div className="game-surface grid gap-4">
            <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
                {announcement}
            </div>
            <section
                ref={stageRef}
                aria-labelledby="booster-stage"
                className="grid scroll-mt-4 grid-cols-[minmax(0,1fr)] gap-3 rounded-3xl border bg-card p-3 shadow-card sm:p-4"
            >
                <h2 id="booster-stage" className="px-1 text-xl font-extrabold">
                    {heading}
                </h2>
                {phase !== "summary" ? (
                    <div
                        className={cn(
                            "booster-arena relative grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-2 overflow-hidden rounded-2xl p-3",
                            sealed
                                ? "min-h-[clamp(21rem,calc(100dvh-27rem),30rem)]"
                                : "min-h-[clamp(21rem,58dvh,30rem)]",
                        )}
                    >
                        {skippable ? (
                            <span
                                aria-hidden="true"
                                className="pack-rays pointer-events-none absolute -inset-[20%]"
                            />
                        ) : null}
                        <div className="relative flex min-h-6 items-center justify-center gap-2">
                            {phase === "idle" && !insufficient ? (
                                <p className="text-center text-sm font-medium text-balance">
                                    Glissez sur la bande pour déchirer le paquet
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
                {phase === "idle" && failure ? (
                    <p className="flex items-start gap-2 rounded-2xl border-2 border-destructive-text bg-card p-3 text-sm font-medium max-[14rem]:flex-col max-[14rem]:p-2">
                        <CircleAlert
                            className="mt-0.5 size-5 shrink-0 text-destructive-text"
                            aria-hidden="true"
                        />
                        <span>{failure}</span>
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
            <div
                data-bar=""
                onKeyDown={ignoreRepeat}
                className="sticky bottom-dock z-20 flex flex-wrap gap-2 rounded-2xl border-2 bg-card p-2 shadow-lift lg:mx-auto lg:w-fit lg:max-w-full lg:justify-center"
            >
                {waiting && insufficient ? (
                    <p id={messageId} className="basis-full px-2 pt-1 text-sm font-semibold">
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
                    aria-label={label === "Passer" ? "Passer l’animation" : undefined}
                    className={cn(
                        "min-h-16 min-w-0 shrink grow has-[>svg]:px-3 aria-disabled:opacity-60 lg:min-w-64 lg:grow-0",
                        opened && COMPACT,
                    )}
                >
                    <Icon
                        aria-hidden="true"
                        className={drawing ? "motion-safe:animate-spin" : undefined}
                    />
                    <span className="grid text-left leading-tight">
                        <span>{label}</span>
                        {waiting ? (
                            <span className="text-xs font-medium">
                                {formatCount(BOOSTER_PRICE)} pièces
                            </span>
                        ) : null}
                    </span>
                </Button>
                {opened ? (
                    <Button
                        variant="outline"
                        onClick={finish}
                        className={cn(
                            "min-h-16 min-w-0 shrink grow has-[>svg]:px-3 lg:grow-0",
                            COMPACT,
                        )}
                    >
                        <FastForward aria-hidden="true" />
                        Tout révéler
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
                            {dailyAvailable ? "Récupérer mes pièces" : "Retour aux jeux"}
                        </Link>
                    </Button>
                ) : null}
            </div>
            <p className="mx-auto max-w-prose px-1 text-center text-sm text-muted-foreground">
                {PACK_SIZE} Pokémon différents, dont au moins une carte peu commune ou mieux. Chaque
                booster coûte {formatCount(BOOSTER_PRICE)} pièces.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-1">
                <DropRates pool={pool} state={state} total={entries.length} />
                {ready ? (
                    <p className="text-sm text-muted-foreground">
                        Garantie de chance : {Math.min(state.sinceRare, PITY_LIMIT - 1)} sur{" "}
                        {PITY_LIMIT - 1}
                    </p>
                ) : null}
            </div>
        </div>
    );
}
