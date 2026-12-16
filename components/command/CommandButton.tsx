"use client";

import { Command, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";
import { useIsMac } from "@/hooks/useIsMac";
import { openCommandPalette } from "@/lib/command";
import { cn } from "@/lib/utils";

interface CommandButtonProps {
    className?: string;
}

/**
 * Visible button that opens the command palette, 48 px tall, with the shortcut hint from 1024 px.
 *
 * Touch users have no keyboard shortcut, so this is their way in. "Quick search" is the accessible
 * name, kept visually hidden because the header never has room for it. A key hint is shown instead:
 * the Command icon on Apple platforms, the word Ctrl elsewhere, then K. The hint is hidden from
 * assistive technology and the shortcut is declared with aria-keyshortcuts.
 *
 * @param className - Extra classes, used to restyle the button on the red shell
 */
export function CommandButton({ className }: CommandButtonProps) {
    const i18n = useI18n();
    const isMac = useIsMac();

    return (
        <Button
            type="button"
            variant="outline"
            size="icon-lg"
            aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
            onClick={openCommandPalette}
            className={cn("group shrink-0 lg:w-auto lg:gap-2 lg:px-4", className)}
        >
            <Search className="size-5 transition-[scale] group-hover:zoom-art" aria-hidden="true" />
            <span className="sr-only">{i18n.t("command.title")}</span>
            <kbd
                aria-hidden="true"
                className="hidden items-center gap-1 rounded-md border border-current/50 px-1.5 py-0.5 font-sans text-xs font-bold lg:inline-flex"
            >
                {isMac ? <Command className="size-3" /> : "Ctrl"}
                <span>K</span>
            </kbd>
        </Button>
    );
}
