"use client";

import { Fragment, useId, useMemo, useState } from "react";

import { SearchField } from "@/components/list/SearchField";
import { PokemonImage } from "@/components/PokemonImage";
import { TypeIcon } from "@/components/TypeIcon";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/hooks/useI18n";
import { formatNumber, typeName } from "@/lib/format";
import { getAll, search } from "@/lib/pokemon";

interface PokemonPickerProps {
    open: boolean;
    title: string;
    excluded: readonly number[];
    onOpenChange: (open: boolean) => void;
    onSelect: (id: number) => void;
    onCloseFocus: () => void;
}

// Maximum number of rows rendered, a longer list is narrowed by typing
const MAX_RESULTS = 30;

/**
 * Search dialog to choose one Pokemon by name or number, built for a thumb.
 *
 * A Radix dialog traps the focus and returns it to the button that opened it. It holds a labelled
 * search field (16 px text, no auto-correction) and a list of 56 px tall buttons, so the list is
 * a real list of real buttons that screen readers and keyboards handle natively. The number of
 * results is announced politely, and Enter takes a single one. Pokemon already compared are left
 * out. The search runs on the
 * name in the language on screen or the number, ignoring accents and case.
 *
 * @param open - Whether the dialog is shown
 * @param title - Dialog title, for example "Choisir le Pokemon A"
 * @param excluded - Ids already compared, not offered again
 * @param onOpenChange - Called with the new state when the dialog asks to open or close
 * @param onSelect - Called with the chosen id, the dialog closes itself afterwards
 * @param onCloseFocus - Called when the dialog has closed, so the page puts the focus where it belongs
 */
export function PokemonPicker({
    open,
    title,
    excluded,
    onOpenChange,
    onSelect,
    onCloseFocus,
}: PokemonPickerProps) {
    const [query, setQuery] = useState("");
    const i18n = useI18n();
    const searchId = useId();

    const matches = useMemo(
        () =>
            search(i18n.localize(getAll()), query).filter(
                (pokemon) => !excluded.includes(pokemon.id),
            ),
        [query, excluded, i18n],
    );
    const shown = matches.slice(0, MAX_RESULTS);

    const handleOpenChange = (next: boolean) => {
        if (!next) setQuery("");

        onOpenChange(next);
    };

    const handleSelect = (id: number) => {
        setQuery("");
        onSelect(id);
        onOpenChange(false);
    };

    let summary = i18n.t("compare.pickerNone");

    if (matches.length > shown.length) {
        const values = { count: matches.length, shown: shown.length };

        summary = i18n.t("compare.foundShown", values);
    } else if (matches.length > 0) {
        summary = i18n.t("compare.found", { count: matches.length });
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    onCloseFocus();
                }}
                className="top-4 grid-rows-[auto_auto_auto_minmax(0,1fr)] translate-y-0 gap-3 p-4 pt-14 sm:top-[10dvh]"
            >
                <DialogHeader>
                    <DialogTitle className="text-xl">{title}</DialogTitle>
                    <DialogDescription>{i18n.t("compare.pickerHelp")}</DialogDescription>
                </DialogHeader>
                <form
                    className="grid gap-1.5"
                    onSubmit={(event) => {
                        event.preventDefault();

                        if (matches.length === 1) handleSelect(matches[0].id);
                    }}
                >
                    <label htmlFor={searchId} className="text-sm font-semibold">
                        {i18n.t("common.name")}
                    </label>
                    <SearchField
                        id={searchId}
                        value={query}
                        onChange={setQuery}
                        placeholder={i18n.t("compare.pickerPlaceholder")}
                    />
                </form>
                <p role="status" className="text-sm text-muted-foreground">
                    {summary}
                </p>
                <ul className="grid max-h-[50dvh] gap-1.5 overflow-y-auto overscroll-contain">
                    {shown.map((pokemon) => (
                        <li key={pokemon.id}>
                            <button
                                type="button"
                                onClick={() => handleSelect(pokemon.id)}
                                className="press group flex min-h-14 w-full items-center gap-3 rounded-xl border bg-card px-2 text-left focus-visible:-outline-offset-3 hover:border-primary-text hover:bg-secondary active:bg-secondary-press"
                            >
                                <PokemonImage
                                    id={pokemon.id}
                                    name={pokemon.name}
                                    variant="sprite"
                                    decorative
                                    className="size-12 transition-[scale] group-hover:zoom-art group-focus-visible:zoom-art"
                                />
                                <span className="grid min-w-0">
                                    <span className="font-semibold">{pokemon.name}</span>
                                    <span className="flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
                                        <span>{formatNumber(pokemon.id)},</span>
                                        {pokemon.types.map((type, index) => (
                                            <Fragment key={type}>
                                                {index > 0 ? (
                                                    <span>{i18n.t("compare.typeAnd")}</span>
                                                ) : null}
                                                <span className="inline-flex items-center gap-1">
                                                    <TypeIcon type={type} />
                                                    {typeName(type, i18n)}
                                                </span>
                                            </Fragment>
                                        ))}
                                    </span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            </DialogContent>
        </Dialog>
    );
}
