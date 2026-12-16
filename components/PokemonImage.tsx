"use client";

import Image from "next/image";
import { useState } from "react";

import { Pokeball } from "@/components/Pokeball";
import { useI18n } from "@/hooks/useI18n";
import { artworkUrl, spriteUrl } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface PokemonImageProps {
    id: number;
    name: string;
    variant?: "artwork" | "sprite";
    decorative?: boolean;
    priority?: boolean;
    draggable?: boolean;
    className?: string;
}

/**
 * Official artwork or small sprite of a Pokemon, in a square box with a graceful fallback.
 *
 * The box keeps a 1:1 ratio before the image loads, so the page does not jump. When the image
 * fails to load (offline, blocked host) a faded Poke Ball replaces it. Images below the fold are
 * lazy loaded, the first screen should pass priority.
 *
 * @param id - National dex number, picks the image
 * @param name - French name, used for the alternative text
 * @param variant - "artwork" (475 px, default) or "sprite" (96 px, pixelated)
 * @param decorative - Empty alternative text, for images next to the name such as in a card
 * @param priority - Loads eagerly, for the main image of a page
 * @param draggable - False on the game surfaces, where the image must not be dragged out
 * @param className - Size and extra classes, the box is square so set only one dimension
 */
export function PokemonImage({
    id,
    name,
    variant = "artwork",
    decorative = false,
    priority = false,
    draggable,
    className,
}: PokemonImageProps) {
    const [failedId, setFailedId] = useState<number | null>(null);
    const failed = failedId === id;
    const size = variant === "artwork" ? 475 : 96;
    const i18n = useI18n();
    const label = i18n.name({ id, name });
    const alt = decorative ? "" : i18n.t("common.illustration", { name: label });

    return (
        <span className={cn("relative inline-block aspect-square shrink-0", className)}>
            {failed ? (
                <span
                    role={decorative ? undefined : "img"}
                    aria-label={
                        decorative
                            ? undefined
                            : i18n.t("common.illustrationMissing", { name: label })
                    }
                    aria-hidden={decorative ? true : undefined}
                    className="grid size-full place-items-center text-muted-foreground"
                >
                    <Pokeball className="size-1/2 opacity-40" />
                </span>
            ) : (
                <Image
                    ref={(img) => {
                        if (img && img.complete && img.currentSrc && img.naturalWidth === 0) {
                            setFailedId(id);
                        }
                    }}
                    src={variant === "artwork" ? artworkUrl(id) : spriteUrl(id)}
                    alt={alt}
                    width={size}
                    height={size}
                    priority={priority}
                    draggable={draggable}
                    loading={priority ? undefined : "lazy"}
                    onError={() => setFailedId(id)}
                    className={cn(
                        "size-full object-contain",
                        variant === "sprite" && "[image-rendering:pixelated]",
                    )}
                />
            )}
        </span>
    );
}
