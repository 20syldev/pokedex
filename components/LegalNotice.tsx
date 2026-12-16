"use client";

import { createLucideIcon } from "lucide-react";

import { AuthorCard } from "@/components/AuthorCard";
import { Credits } from "@/components/Credits";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { useI18n } from "@/hooks/useI18n";

// Letter i drawn for this project, without the circle of the Lucide one since the button is round
const InfoMark = createLucideIcon("info-mark", [
    ["path", { d: "M12 11v8", key: "stem" }],
    ["path", { d: "M12 5h.01", key: "dot" }],
]);

/**
 * Small round button fixed at the bottom right of every page, opening the credits and legal notices.
 *
 * It never covers the page: below 1024 px it sits in the strip that the bottom tab bar leaves free
 * at its end, from 1024 px in the gutter beside the Dex shell. It keeps its 36 px at large text, so
 * the tabs keep their room. The dialog traps the focus, closes with Escape and hands the focus back
 * to the button.
 *
 * @returns The button and its dialog
 */
export function LegalNotice() {
    const i18n = useI18n();
    return (
        <Dialog>
            <DialogTrigger className="press fixed right-[calc(env(safe-area-inset-right)+4px)] bottom-[calc(env(safe-area-inset-bottom)+(var(--dock-height)-36px)/2)] z-40 grid size-[36px] place-items-center rounded-full border-2 border-input bg-card text-foreground shadow-card hover:bg-secondary focus-visible:outline-offset-1 active:bg-secondary-press lg:bottom-4">
                <InfoMark aria-hidden="true" className="size-[20px]" strokeWidth={3} />
                <span className="sr-only">{i18n.t("legal.button")}</span>
            </DialogTrigger>
            <DialogContent className="gap-4 p-4 max-[22rem]:max-w-[calc(100%-0.5rem)] max-[22rem]:p-3 sm:p-6">
                <DialogHeader className="text-left">
                    <DialogTitle className="pr-10 text-xl leading-tight max-[18rem]:text-base">
                        {i18n.t("legal.title")}
                    </DialogTitle>
                    <DialogDescription>{i18n.t("legal.summary")}</DialogDescription>
                </DialogHeader>
                <AuthorCard />
                <Credits />
            </DialogContent>
        </Dialog>
    );
}
