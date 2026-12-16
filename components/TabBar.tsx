"use client";

import {
    BookOpen,
    Gamepad2,
    GitCompareArrows,
    LibraryBig,
    type LucideIcon,
    Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { useI18n } from "@/hooks/useI18n";
import { useTeam } from "@/hooks/useTeam";
import { isNavActive, NAV_ITEMS } from "@/lib/nav";
import { cn } from "@/lib/utils";

interface TabBarProps {
    placement: "bottom" | "top";
}

// Icon of each destination, keyed by href
const ICONS: Record<string, LucideIcon> = {
    "/": BookOpen,
    "/equipe": Users,
    "/comparer": GitCompareArrows,
    "/jeux": Gamepad2,
    "/collection": LibraryBig,
};

/**
 * Main navigation: a thumb-zone tab bar on phones and tablets, a pill menu in the header on large screens.
 *
 * Render it twice, once with placement "bottom" in the layout and once with "top" in the header:
 * each copy is display none outside its breakpoint (1024 px), so only one landmark exists at a time
 * and keyboard focus never reaches the hidden one. The current page carries aria-current="page" and
 * a filled style, so it is told apart by more than color. The team item shows how many slots are
 * used once the client has hydrated, and the bottom bar keeps clear of the home indicator through
 * the safe-area inset. The bottom bar leaves a 40 px strip free at its end for the legal notice
 * button, and the same at its start from 640 px so the items stay centred. The strip is in pixels,
 * so large text does not widen it. When large text turns the bar into a scrolling row, the current
 * page is brought into view by scrolling the row alone, which scrollIntoView cannot promise.
 * Between 1280 px and 1360 px the header menu tightens its items, so that it shares the row of the
 * logo without covering the title.
 *
 * @param placement - "bottom" for the fixed bar shown below 1024 px, "top" for the header menu shown from 1024 px
 */
export function TabBar({ placement }: TabBarProps) {
    const i18n = useI18n();
    const pathname = usePathname();
    const team = useTeam();
    const bottom = placement === "bottom";
    const listRef = useRef<HTMLUListElement>(null);

    useEffect(() => {
        const list = listRef.current;
        const current = list?.querySelector("[aria-current=page]");

        if (!list || !current) return;

        const room = list.getBoundingClientRect();
        const box = current.getBoundingClientRect();

        list.scrollLeft += Math.min(box.left - room.left, Math.max(0, box.right - room.right));
    }, [pathname, i18n]);

    return (
        <nav
            aria-label={i18n.t("nav.label")}
            className={cn(
                bottom
                    ? "fixed inset-x-0 bottom-0 z-40 border-t-2 bg-card pr-[calc(env(safe-area-inset-right)+40px)] pb-safe pl-[env(safe-area-inset-left)] shadow-dock sm:pl-[calc(env(safe-area-inset-left)+40px)] lg:hidden"
                    : "hidden justify-self-center lg:col-span-full lg:row-start-2 lg:mt-2 lg:block xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:mt-0",
            )}
        >
            <ul
                ref={listRef}
                className={cn(
                    bottom
                        ? "mx-auto grid max-w-xl grid-cols-5 gap-0.5 p-1 max-[18rem]:flex max-[18rem]:gap-0 max-[18rem]:overflow-x-auto min-[360px]:gap-1 min-[360px]:p-1.5"
                        : "flex gap-1.5 rounded-full bg-black/25 p-1 xl:gap-1 min-[85rem]:gap-1.5",
                )}
            >
                {NAV_ITEMS.map((item) => {
                    const Icon = ICONS[item.href];
                    const showCount = item.href === "/equipe" && team.ready && team.count > 0;

                    return (
                        <li
                            key={item.href}
                            className={cn(
                                "min-w-0",
                                bottom && "max-[18rem]:shrink-0 max-[18rem]:grow",
                            )}
                        >
                            <Link
                                href={item.href}
                                aria-current={isNavActive(pathname, item) ? "page" : undefined}
                                className={cn(
                                    "press group relative flex items-center justify-center font-semibold",
                                    bottom
                                        ? "min-h-14 flex-col gap-0.5 rounded-xl px-0.5 text-[0.6875rem] max-[18rem]:min-w-[40px] short:min-h-11 short:flex-row short:gap-2 tracking-tight outline-offset-[-3px] min-[360px]:text-xs hover:bg-secondary active:bg-secondary-press aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground aria-[current=page]:shadow-key aria-[current=page]:active:bg-primary-press"
                                        : "min-h-11 gap-2 rounded-full px-5 xl:px-3.5 min-[85rem]:px-5 text-sm font-bold text-shell-foreground hover:bg-white/15 active:bg-white/25 aria-[current=page]:bg-white aria-[current=page]:text-ink aria-[current=page]:shadow-key aria-[current=page]:active:bg-white/90",
                                )}
                            >
                                <span className="relative transition-[scale] group-hover:zoom-art group-aria-[current=page]:pop">
                                    <Icon className="size-6 lg:size-5" aria-hidden="true" />
                                    {showCount && bottom ? (
                                        <span
                                            aria-hidden="true"
                                            className="absolute -top-1.5 left-full -ml-2 min-w-5 rounded-full bg-accent px-1 text-center text-xs leading-5 font-bold text-accent-foreground"
                                        >
                                            {team.count}
                                        </span>
                                    ) : null}
                                </span>
                                <span>{i18n.t(`nav.${item.id}`)}</span>
                                {showCount ? (
                                    <>
                                        <span
                                            aria-hidden="true"
                                            className="hidden rounded-full bg-black/25 px-2 text-xs leading-5 lg:inline"
                                        >
                                            {team.count}/{team.max}
                                        </span>
                                        <span className="sr-only">
                                            {i18n.t("nav.teamCount", {
                                                count: team.count,
                                                max: team.max,
                                            })}
                                        </span>
                                    </>
                                ) : null}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
