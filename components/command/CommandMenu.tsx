"use client";

import { Command } from "cmdk";
import {
    BookOpen,
    CircleHelp,
    Delete,
    Gamepad2,
    Gift,
    GitCompareArrows,
    LibraryBig,
    type LucideIcon,
    Search,
    Shuffle,
    Sprout,
    Users,
    X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useMemo, useRef, useState } from "react";

import { PokemonImage } from "@/components/PokemonImage";
import { TypeBadge } from "@/components/TypeBadge";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useI18n } from "@/hooks/useI18n";
import { useIsMac } from "@/hooks/useIsMac";
import { POKEMON_COUNT } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import type { MessageKey } from "@/lib/i18n";
import { getAll, normalize, search } from "@/lib/pokemon";
import { cn } from "@/lib/utils";

interface PageEntry {
    href: string;
    label: MessageKey;
    icon: LucideIcon;
    keywords: MessageKey;
}

interface CommandMenuProps {
    onNavigate: () => void;
}

// Shared look of every entry: 48 px tall at least, a visible outline on the highlighted one
const ITEM_CLASS =
    "press group flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-3 py-1.5 transition-[background-color,translate,scale] active:bg-secondary-press data-[selected=true]:bg-secondary data-[selected=true]:outline-2 data-[selected=true]:outline-offset-[-2px] data-[selected=true]:outline-foreground";

// Number of Pokemon listed at most, the list stays short enough for a phone screen
const MAX_POKEMON = 8;

// Destinations of the site, with extra words that also find them
const PAGES: readonly PageEntry[] = [
    {
        href: "/",
        label: "nav.dex",
        icon: BookOpen,
        keywords: "command.keywords.dex",
    },
    {
        href: "/equipe",
        label: "nav.team",
        icon: Users,
        keywords: "command.keywords.team",
    },
    {
        href: "/comparer",
        label: "nav.compare",
        icon: GitCompareArrows,
        keywords: "command.keywords.compare",
    },
    {
        href: "/jeux",
        label: "nav.games",
        icon: Gamepad2,
        keywords: "command.keywords.games",
    },
    {
        href: "/quiz",
        label: "command.quiz",
        icon: CircleHelp,
        keywords: "command.keywords.quiz",
    },
    {
        href: "/boosters",
        label: "pages.boosters.title",
        icon: Gift,
        keywords: "command.keywords.boosters",
    },
    {
        href: "/herbes",
        label: "pages.meadow.title",
        icon: Sprout,
        keywords: "command.keywords.meadow",
    },
    {
        href: "/collection",
        label: "nav.collection",
        icon: LibraryBig,
        keywords: "command.keywords.collection",
    },
];

/**
 * Picks a random national dex number.
 *
 * @returns An integer from 1 to POKEMON_COUNT
 */
function randomId(): number {
    return 1 + Math.floor(Math.random() * POKEMON_COUNT);
}

/**
 * Keeps the keys of a header button from the list, which would answer Enter with the highlighted
 * entry instead of pressing the button.
 *
 * @param event - Key press on the button
 */
function keepKey(event: KeyboardEvent<HTMLButtonElement>): void {
    if (event.key === "Enter") event.stopPropagation();
}

/**
 * Content of the command palette: search field, pages, matching Pokemon and a key hint.
 *
 * cmdk handles the combobox and listbox semantics and the arrow keys. Its own filtering is off
 * because 1025 items would be slow: the list is built with the shared search (name or number,
 * accents ignored). With nothing typed only the pages and a random Pokemon are offered. A polite
 * status line, updated once typing pauses, tells how many results there are. This module loads
 * on demand, see CommandPalette.
 *
 * @param onNavigate - Called when an entry is chosen, to close the dialog
 */
export function CommandMenu({ onNavigate }: CommandMenuProps) {
    const router = useRouter();
    const isMac = useIsMac();
    const i18n = useI18n();
    const [query, setQuery] = useState("");
    const needle = normalize(query);
    const inputRef = useRef<HTMLInputElement>(null);

    const pokemon = useMemo(
        () => (needle === "" ? [] : search(i18n.localize(getAll()), query).slice(0, MAX_POKEMON)),
        [needle, query, i18n],
    );
    const pages = useMemo(
        () =>
            PAGES.filter(
                (page) =>
                    needle === "" ||
                    normalize(`${i18n.t(page.label)} ${i18n.t(page.keywords)}`).includes(needle),
            ),
        [needle, i18n],
    );
    const showRandom =
        needle === "" || normalize(i18n.t("command.randomKeywords")).includes(needle);
    const total = pokemon.length + pages.length + (showRandom ? 1 : 0);
    const status = useDebouncedValue(
        total === 0 ? i18n.t("command.none") : i18n.t("command.results", { count: total }),
        500,
    );

    const go = (href: string) => {
        onNavigate();
        router.push(href);
    };

    return (
        <Command
            shouldFilter={false}
            loop
            label={i18n.t("command.label")}
            className="flex min-h-0 flex-col"
        >
            <div className="flex items-center gap-1 border-b-2 p-3">
                <div className="relative min-w-0 flex-1">
                    <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-primary-text"
                    />
                    <Command.Input
                        ref={inputRef}
                        autoFocus
                        value={query}
                        onValueChange={setQuery}
                        placeholder={i18n.t("command.placeholder")}
                        inputMode="search"
                        enterKeyHint="go"
                        autoComplete="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        className={cn(
                            "h-12 w-full rounded-full border-[1.5px] border-input bg-card pl-12 text-base font-medium hover:border-foreground placeholder:text-muted-foreground max-[22.5rem]:placeholder:text-sm",
                            query === "" ? "pr-4" : "pr-12",
                        )}
                    />
                    {query !== "" ? (
                        <button
                            type="button"
                            onKeyDown={keepKey}
                            onClick={() => {
                                setQuery("");
                                inputRef.current?.focus();
                            }}
                            className="press absolute top-0 right-0 grid size-12 place-items-center rounded-full hover:bg-secondary active:bg-secondary-press"
                        >
                            <Delete aria-hidden="true" className="size-5" />
                            <span className="sr-only">{i18n.t("common.searchClear")}</span>
                        </button>
                    ) : null}
                </div>
                <button
                    type="button"
                    onKeyDown={keepKey}
                    onClick={onNavigate}
                    className="press group grid size-12 shrink-0 place-items-center rounded-full hover:bg-secondary active:bg-secondary-press"
                >
                    <X aria-hidden="true" className="size-5 transition-[rotate] group-hover:turn" />
                    <span className="sr-only">{i18n.t("common.close")}</span>
                </button>
            </div>

            <Command.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-primary-text [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:font-heading">
                <Command.Empty className="px-3 py-8 text-center text-sm font-semibold">
                    {i18n.t("command.empty", { query })}
                </Command.Empty>

                {pokemon.length > 0 ? (
                    <Command.Group heading={i18n.t("command.pokemon")}>
                        {pokemon.map((item) => (
                            <Command.Item
                                key={item.id}
                                value={`pokemon-${item.id}`}
                                onSelect={() => go(`/pokemon/${item.id}/`)}
                                className={ITEM_CLASS}
                            >
                                <PokemonImage
                                    id={item.id}
                                    name={item.name}
                                    variant="sprite"
                                    decorative
                                    className="size-11"
                                />
                                <span className="grid min-w-0 flex-1">
                                    <span className="font-bold">{item.name}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {formatNumber(item.id)}
                                    </span>
                                </span>
                                <span className="flex gap-1">
                                    {item.types.map((type) => (
                                        <TypeBadge key={type} type={type} />
                                    ))}
                                </span>
                            </Command.Item>
                        ))}
                    </Command.Group>
                ) : null}

                {pages.length > 0 || showRandom ? (
                    <Command.Group heading={i18n.t("command.pages")}>
                        {pages.map((page) => (
                            <Command.Item
                                key={page.href}
                                value={`page-${page.href}`}
                                onSelect={() => go(page.href)}
                                className={ITEM_CLASS}
                            >
                                <page.icon aria-hidden="true" className="size-5 shrink-0" />
                                <span className="font-semibold">{i18n.t(page.label)}</span>
                            </Command.Item>
                        ))}
                        {showRandom ? (
                            <Command.Item
                                value="action-random"
                                onSelect={() => go(`/pokemon/${randomId()}/`)}
                                className={ITEM_CLASS}
                            >
                                <Shuffle aria-hidden="true" className="size-5 shrink-0" />
                                <span className="font-semibold">{i18n.t("command.random")}</span>
                            </Command.Item>
                        ) : null}
                    </Command.Group>
                ) : null}
            </Command.List>

            <p role="status" className="sr-only">
                {status}
            </p>
            <p className="hidden border-t-2 px-4 py-2.5 text-xs text-muted-foreground lg:block">
                {i18n.t("command.keys", { key: isMac ? "Cmd" : "Ctrl" })}
            </p>
        </Command>
    );
}
