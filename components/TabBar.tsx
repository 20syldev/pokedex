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
 * the safe-area inset.
 *
 * @param placement - "bottom" for the fixed bar shown below 1024 px, "top" for the header menu shown from 1024 px
 */
export function TabBar({ placement }: TabBarProps) {
    const pathname = usePathname();
    const team = useTeam();
    const bottom = placement === "bottom";

    return (
        <nav
            aria-label="Navigation principale"
            className={cn(
                bottom
                    ? "fixed inset-x-0 bottom-0 z-40 border-t-2 bg-card px-safe pb-safe shadow-dock lg:hidden"
                    : "hidden justify-self-center lg:col-span-full lg:row-start-2 lg:mt-2 lg:block xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:mt-0",
            )}
        >
            <ul
                className={cn(
                    bottom
                        ? "mx-auto grid max-w-xl grid-cols-5 gap-0.5 p-1 max-[18rem]:flex max-[18rem]:overflow-x-auto min-[360px]:gap-1 min-[360px]:p-1.5"
                        : "flex gap-1.5 rounded-full bg-black/25 p-1",
                )}
            >
                {NAV_ITEMS.map((item) => {
                    const Icon = ICONS[item.href];
                    const showCount = item.href === "/equipe" && team.ready && team.count > 0;

                    return (
                        <li
                            key={item.href}
                            className={cn("min-w-0", bottom && "max-[18rem]:shrink-0")}
                        >
                            <Link
                                href={item.href}
                                aria-current={isNavActive(pathname, item) ? "page" : undefined}
                                className={cn(
                                    "press group relative flex items-center justify-center font-semibold",
                                    bottom
                                        ? "min-h-14 flex-col gap-0.5 rounded-xl px-0.5 text-[0.6875rem] short:min-h-11 short:flex-row short:gap-2 tracking-tight outline-offset-[-3px] min-[360px]:text-xs hover:bg-secondary active:bg-secondary-press aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground aria-[current=page]:shadow-key aria-[current=page]:active:bg-primary-press"
                                        : "min-h-11 gap-2 rounded-full px-5 text-sm font-bold text-shell-foreground hover:bg-white/15 active:bg-white/25 aria-[current=page]:bg-white aria-[current=page]:text-ink aria-[current=page]:shadow-key aria-[current=page]:active:bg-white/90",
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
                                <span>{item.label}</span>
                                {showCount ? (
                                    <>
                                        <span
                                            aria-hidden="true"
                                            className="hidden rounded-full bg-black/25 px-2 text-xs leading-5 lg:inline"
                                        >
                                            {team.count}/{team.max}
                                        </span>
                                        <span className="sr-only">
                                            , {team.count} sur {team.max}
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
