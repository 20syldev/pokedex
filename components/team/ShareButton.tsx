"use client";

import { Copy, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ShortText } from "@/components/ShortText";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/hooks/useHydrated";
import { useI18n } from "@/hooks/useI18n";
import { canShareNatively, shareLink } from "@/lib/share";
import { cn } from "@/lib/utils";

interface ShareButtonProps {
    title: string;
    text: string;
    getUrl: () => string;
    variant?: "default" | "outline";
    className?: string;
    compact?: boolean;
}

/**
 * Button that shares a link with the native share sheet, or copies it when the browser has none.
 *
 * The label says what will happen, "Share" with the share sheet and "Copy the link" without,
 * once the client knows. The outcome is announced through a toast (a polite live region), and a
 * failure shows the link itself so it can still be copied by hand.
 *
 * @param title - Title given to the share sheet
 * @param text - Sentence given to the share sheet
 * @param getUrl - Builds the absolute link at click time, so it always reflects the current state
 * @param variant - Button look, "default" is the primary red key
 * @param className - Extra classes
 * @param compact - Shortens "Copy the link" below 400 px, to share a row with another button
 */
export function ShareButton({
    title,
    text,
    getUrl,
    variant = "default",
    className,
    compact = false,
}: ShareButtonProps) {
    const i18n = useI18n();
    const ready = useHydrated();
    const [busy, setBusy] = useState(false);
    const native = ready && canShareNatively();
    const Icon = native ? Share2 : Copy;

    const handleClick = async () => {
        if (busy) return;

        const url = getUrl();

        setBusy(true);

        const outcome = await shareLink({ title, text, url });

        setBusy(false);

        if (outcome === "copied") toast.success(i18n.t("share.copied"));
        if (outcome === "failed") {
            toast.error(i18n.t("share.failed"), {
                description: url,
                duration: 15000,
            });
        }
    };

    return (
        <Button
            type="button"
            variant={variant}
            size="lg"
            aria-disabled={busy}
            onClick={handleClick}
            className={cn("min-w-0 px-4", className)}
        >
            <Icon aria-hidden="true" />
            {native ? (
                i18n.t("share.share")
            ) : compact ? (
                <ShortText full={i18n.t("share.copy")} short={i18n.t("share.copyShort")} />
            ) : (
                i18n.t("share.copy")
            )}
        </Button>
    );
}
