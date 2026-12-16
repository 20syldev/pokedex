"use client";

import { ExternalLink } from "lucide-react";

import { useI18n } from "@/hooks/useI18n";
import { AUTHOR } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface SignatureProps {
    className?: string;
}

/**
 * Compact author signature linking to the personal site, shown on every page.
 *
 * The link keeps a 44 px tall touch target. The visible text is part of the accessible name.
 *
 * @param className - Extra classes, for example to restyle the link on the red shell
 */
export function Signature({ className }: SignatureProps) {
    const i18n = useI18n();
    return (
        <a
            href={AUTHOR.url}
            target="_blank"
            rel="noopener"
            className={cn(
                "group inline-flex max-w-full touch-target items-center gap-1.5 text-xs font-medium active:opacity-70",
                className,
            )}
        >
            <span className="link-fill min-w-0">
                {i18n.t("author.signature")}{" "}
                <strong className="font-bold underline underline-offset-4 group-hover:no-underline group-focus-visible:no-underline">
                    {AUTHOR.name}
                </strong>
            </span>
            <span className="sr-only">{i18n.t("common.newTab")}</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
    );
}
