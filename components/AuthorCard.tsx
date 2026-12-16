import { ExternalLink } from "lucide-react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { AUTHOR, LOGO_SRC } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface AuthorCardProps {
    compact?: boolean;
}

/**
 * The author logo, a pastel disc. Always decorative: the name of the author is written next to it.
 *
 * @param className - Size and extra classes
 * @returns The logo image
 */
function Logo({ className }: { className: string }) {
    return (
        <Image
            src={LOGO_SRC}
            alt=""
            width={192}
            height={192}
            unoptimized
            className={cn("shrink-0", className)}
        />
    );
}

/**
 * Card signing the author: logo, name, role and link on the home page, a pill everywhere else.
 *
 * The full card lays the logo, the name and the role on one line, with the link to the site at the
 * end of it. On narrow screens the link takes its own line. The compact variant keeps only the
 * logo, the name and the link in one 48 px tall pill.
 *
 * @param compact - Renders the pill instead of the card
 * @returns The landmark holding the signature
 */
export function AuthorCard({ compact = false }: AuthorCardProps) {
    if (compact) {
        return (
            <aside aria-label="Auteur">
                <a
                    href={AUTHOR.url}
                    target="_blank"
                    rel="noopener"
                    className="lift group inline-flex min-h-12 max-w-full items-center gap-3 rounded-full border border-border bg-card py-1 pr-5 pl-1 text-sm shadow-card transition-[translate,scale,box-shadow] max-[18rem]:gap-2 max-[18rem]:rounded-3xl max-[18rem]:px-3 max-[18rem]:[&>img]:hidden"
                >
                    <Logo className="size-10" />
                    <span className="min-w-0 text-muted-foreground">
                        Conçu par{" "}
                        <strong className="font-bold text-foreground">{AUTHOR.name}</strong>
                    </span>
                    <span className="sr-only">(nouvel onglet)</span>
                    <ExternalLink
                        className="size-4 shrink-0 transition-[translate] group-hover:nudge-away group-focus-visible:nudge-away"
                        aria-hidden="true"
                    />
                </a>
            </aside>
        );
    }

    return (
        <aside aria-label="Auteur" className="mx-auto w-full max-w-xl">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-card max-[18rem]:grid-cols-1 max-[18rem]:justify-items-center max-[18rem]:p-3 max-[18rem]:text-center sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                <Logo className="size-16" />
                <div>
                    <p className="font-heading text-xl leading-tight font-extrabold tracking-tight">
                        {AUTHOR.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                        Conception, design et intégration
                    </p>
                </div>
                <Button
                    asChild
                    size="lg"
                    className="col-span-2 bg-foreground max-[18rem]:col-span-1 max-[18rem]:justify-self-stretch max-[18rem]:px-2 text-card hover:bg-foreground/90 active:bg-foreground/85 sm:col-span-1"
                >
                    <a href={AUTHOR.url} target="_blank" rel="noopener" className="group/site">
                        Voir mon site
                        <span className="sr-only">(nouvel onglet)</span>
                        <ExternalLink
                            className="transition-[translate] group-hover/site:nudge-away"
                            aria-hidden="true"
                        />
                    </a>
                </Button>
            </div>
        </aside>
    );
}
