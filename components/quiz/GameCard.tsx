import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

interface GameCardProps {
    href: string;
    title: string;
    description: string;
    icon: LucideIcon;
    cta: string;
    children?: ReactNode;
}

/**
 * Large card of the games hub: one link that covers the whole card, a title, a description and facts.
 *
 * The title is the only link and a pseudo element stretches its hit area over the card, so a whole
 * card is one big target (and one stop for keyboard and screen reader users) without nesting
 * interactive elements. The focus ring is drawn around the card. The call to action is plain text
 * with a chevron, not a second button.
 *
 * @param href - Destination of the game
 * @param title - Name of the game, the h2 and the link text
 * @param description - One or two sentences about the game
 * @param icon - Lucide icon for the tile
 * @param cta - Short call to action shown at the bottom of the card, for example "Jouer"
 * @param children - Extra lines of facts shown above the call to action
 */
export function GameCard({ href, title, description, icon: Icon, cta, children }: GameCardProps) {
    return (
        <li className="lift group relative grid content-start gap-3 rounded-3xl border bg-card p-5 shadow-card max-[14rem]:p-3 transition-[translate,scale,box-shadow,border-color] has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring hover:border-primary-text">
            <span
                aria-hidden="true"
                className="grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-key transition-[rotate,scale] duration-200 group-hover:tilt group-hover:zoom-art group-has-focus-visible:tilt"
            >
                <Icon className="size-8" />
            </span>
            <h2 className="text-2xl font-extrabold max-[22rem]:text-xl">
                <Link
                    href={href}
                    className="outline-none after:absolute after:inset-0 after:rounded-3xl after:content-['']"
                >
                    {title}
                </Link>
            </h2>
            <p className="text-muted-foreground">{description}</p>
            {children ? <div className="grid gap-1 text-sm">{children}</div> : null}
            <span
                aria-hidden="true"
                className="mt-1 inline-flex items-center gap-1 font-bold text-primary-text"
            >
                {cta}
                <ChevronRight className="size-5 transition-[translate] group-hover:nudge-right group-has-focus-visible:nudge-right" />
            </span>
        </li>
    );
}
