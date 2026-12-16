import { SITE_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface CardBackProps {
    className?: string;
}

/**
 * Face down side of a booster card, drawn in CSS: the red case of the Dex and its lens.
 *
 * It is decorative and hidden from assistive technology, the card behind it says everything.
 *
 * @param className - Size and position, the back takes the box it is given
 */
export function CardBack({ className }: CardBackProps) {
    return (
        <div
            aria-hidden="true"
            className={cn(
                "card-back grid grid-rows-[minmax(0,1fr)_auto] justify-items-center gap-2 overflow-hidden rounded-2xl p-3",
                className,
            )}
        >
            <span className="lens aspect-square w-2/5 self-center" />
            <span className="text-center text-[0.625rem] font-bold tracking-[0.2em] uppercase">
                {SITE_NAME}
            </span>
        </div>
    );
}
