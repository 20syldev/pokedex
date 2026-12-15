import { ExternalLink } from "lucide-react";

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
    return (
        <a
            href={AUTHOR.url}
            className={cn(
                "inline-flex touch-target items-center gap-1.5 text-xs font-medium underline-offset-4 hover:underline",
                className,
            )}
        >
            <span>
                Conçu par <strong className="font-bold underline">{AUTHOR.name}</strong>
            </span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
    );
}
