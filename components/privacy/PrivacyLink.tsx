"use client";

import Link from "next/link";

import { DialogClose } from "@/components/ui/dialog";
import { useI18n } from "@/hooks/useI18n";

/**
 * Link to the privacy page, for the notes shown inside a dialog: following it closes the dialog,
 * which would otherwise stay over the page.
 *
 * @returns The link, only usable within a Dialog
 */
export function PrivacyLink() {
    const i18n = useI18n();

    return (
        <DialogClose asChild>
            <Link
                href="/confidentialite/"
                className="link-fill justify-self-start py-1 text-sm font-bold text-foreground underline underline-offset-4 active:opacity-70"
            >
                {i18n.t("privacy.more")}
            </Link>
        </DialogClose>
    );
}
