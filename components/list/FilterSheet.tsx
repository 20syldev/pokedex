import { SlidersHorizontal, X } from "lucide-react";
import { Dialog, Popover } from "radix-ui";
import type { RefObject } from "react";

import { FilterPanel } from "@/components/list/FilterPanel";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogOverlay, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/hooks/useI18n";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { countFilters, type ListState } from "@/lib/listQuery";

interface FilterSheetProps {
    state: ListState;
    onChange: (updater: (current: ListState) => ListState) => void;
    resultCount: number;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    triggerRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Filter and sort panel: a bottom sheet on phones and tablets, a popover under the button from 1024 px.
 *
 * The trigger is a 48 px button whose visible word "Filtres" collapses to the icon on the narrowest
 * screens (the word stays in the accessible name, with the number of active filters). The sheet is
 * a modal dialog capped at 90% of the dynamic viewport height, so the on-screen keyboard and the
 * browser bars never push the footer away, and it honours the safe-area inset. The popover is
 * non modal: Escape and a click outside close it and focus returns to the button.
 *
 * @param state - Current list state, used for the badge and the panel
 * @param onChange - Applies an update to the state
 * @param resultCount - Number of Pokemon the current state matches
 * @param open - Whether the panel is open
 * @param onOpenChange - Called when the panel asks to open or close
 * @param triggerRef - Ref of the trigger button, so the page can return focus to it
 */
export function FilterSheet({
    state,
    onChange,
    resultCount,
    open,
    onOpenChange,
    triggerRef,
}: FilterSheetProps) {
    const i18n = useI18n();
    const desktop = useMediaQuery("(min-width: 64rem)");
    const active = countFilters(state);
    const close = () => onOpenChange(false);

    const trigger = (
        <Button
            ref={triggerRef}
            type="button"
            variant="secondary"
            size="icon-lg"
            className="relative shrink-0 border-[1.5px] border-input bg-card min-[420px]:w-auto min-[420px]:px-5"
        >
            <SlidersHorizontal aria-hidden="true" className="size-5" />
            <span className="sr-only text-base min-[420px]:not-sr-only">
                {i18n.t("filters.button")}
            </span>
            {active > 0 ? (
                <>
                    <span
                        key={active}
                        aria-hidden="true"
                        className="pop absolute -top-1.5 -right-1.5 grid min-w-6 place-items-center rounded-full bg-primary px-1.5 text-xs leading-6 font-bold text-primary-foreground"
                    >
                        {active}
                    </span>
                    <span className="sr-only">{i18n.t("filters.active", { count: active })}</span>
                </>
            ) : null}
        </Button>
    );

    const header = (
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-1">
            <h2 className="text-xl font-extrabold">{i18n.t("filters.title")}</h2>
            <Button type="button" variant="ghost" size="icon" onClick={close}>
                <X aria-hidden="true" className="size-5" />
                <span className="sr-only">{i18n.t("common.close")}</span>
            </Button>
        </div>
    );

    if (desktop) {
        return (
            <Popover.Root open={open} onOpenChange={onOpenChange}>
                <Popover.Trigger asChild>{trigger}</Popover.Trigger>
                <Popover.Portal>
                    <Popover.Content
                        align="end"
                        sideOffset={10}
                        collisionPadding={16}
                        aria-label={i18n.t("filters.title")}
                        className="z-50 flex max-h-(--radix-popover-content-available-height) w-[min(36rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border-2 bg-popover text-popover-foreground shadow-lift data-[state=closed]:motion-safe:animate-out data-[state=closed]:motion-safe:fade-out-0 data-[state=closed]:motion-safe:zoom-out-95 data-[state=open]:motion-safe:animate-in data-[state=open]:motion-safe:fade-in-0 data-[state=open]:motion-safe:zoom-in-95 data-[state=open]:motion-safe:slide-in-from-top-2"
                    >
                        {header}
                        <FilterPanel
                            state={state}
                            onChange={onChange}
                            resultCount={resultCount}
                            onDone={close}
                        />
                    </Popover.Content>
                </Popover.Portal>
            </Popover.Root>
        );
    }

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
            <Dialog.Portal>
                <DialogOverlay />
                <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-t-3xl border-t-2 bg-popover text-popover-foreground shadow-lift data-[state=closed]:motion-safe:animate-out data-[state=closed]:motion-safe:slide-out-to-bottom data-[state=open]:motion-safe:animate-in data-[state=open]:motion-safe:slide-in-from-bottom">
                    <span
                        aria-hidden="true"
                        className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-border"
                    />
                    <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-1">
                        <DialogTitle className="text-xl leading-tight font-extrabold">
                            {i18n.t("filters.title")}
                        </DialogTitle>
                        <Dialog.Close asChild>
                            <Button type="button" variant="ghost" size="icon">
                                <X aria-hidden="true" className="size-5" />
                                <span className="sr-only">{i18n.t("common.close")}</span>
                            </Button>
                        </Dialog.Close>
                    </div>
                    <DialogDescription className="sr-only">
                        {i18n.t("filters.help")}
                    </DialogDescription>
                    <FilterPanel
                        state={state}
                        onChange={onChange}
                        resultCount={resultCount}
                        onDone={close}
                    />
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
