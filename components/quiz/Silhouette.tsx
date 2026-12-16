"use client";

import { PokemonImage } from "@/components/PokemonImage";
import { useI18n } from "@/hooks/useI18n";
import { cn } from "@/lib/utils";

interface SilhouetteProps {
    id: number;
    name: string;
    revealed: boolean;
    className?: string;
}

/**
 * Official artwork shown as a black silhouette until the answer, then revealed in color.
 *
 * The silhouette is a CSS filter (brightness 0), flipped to white in dark mode so it stays visible
 * on the dark stage. With forced colors, whose background may not follow the theme of the app, it
 * turns mid grey, which shows on black as on white. The reveal is a short filter transition that only runs when motion is allowed.
 * The accessible name stays neutral until the reveal, so the alternative text never gives the answer
 * away, then becomes the name of the Pokemon.
 *
 * @param id - National dex number of the Pokemon to show
 * @param name - French name, used only once revealed
 * @param revealed - True after the answer
 * @param className - Extra classes for the stage, for example to cap its size
 */
export function Silhouette({ id, name, revealed, className }: SilhouetteProps) {
    const i18n = useI18n();
    return (
        <div
            role="img"
            aria-label={
                revealed
                    ? i18n.t("common.illustration", { name: i18n.name({ id, name }) })
                    : i18n.t("quiz.mystery")
            }
            className={cn(
                "flex w-full items-center justify-center overflow-hidden rounded-3xl bg-secondary shadow-screen",
                className,
            )}
        >
            <PokemonImage
                id={id}
                name={name}
                decorative
                priority
                className={cn(
                    "h-[88%] w-auto drop-shadow-lg transition-[filter,scale] duration-700 ease-dex motion-reduce:transition-none",
                    revealed
                        ? "scale-100 brightness-100 invert-0"
                        : "scale-95 brightness-0 dark:invert forced-colors:invert-50 dark:forced-colors:invert-50",
                )}
            />
        </div>
    );
}
