import type { CSSProperties } from "react";

import { sparkRing } from "@/lib/opening";
import { cn } from "@/lib/utils";

interface SparksProps {
    count: number;
    seed?: number;
    delay?: number;
    color?: string;
    rainbow?: boolean;
    className?: string;
}

/**
 * One burst of shards of light flying out from the center of its parent, purely decorative.
 *
 * Each shard is a layer as large as the burst box, so its travel is a percentage of that box and
 * only transform and opacity animate. The layout is derived from the seed, not from Math.random.
 *
 * @param count - Number of shards, nothing is rendered for 0
 * @param seed - Changes the layout
 * @param delay - Milliseconds before the burst
 * @param color - CSS color of the shards
 * @param rainbow - Gives each shard its own hue, for holographic cards
 * @param className - Size and position of the burst box
 */
export function Sparks({
    count,
    seed = 1,
    delay = 0,
    color = "#ffffff",
    rainbow = false,
    className,
}: SparksProps) {
    if (count === 0) return null;

    return (
        <span
            aria-hidden="true"
            className={cn("pointer-events-none absolute inset-0 block", className)}
        >
            {sparkRing(count, seed).map((spark, index) => (
                <span
                    key={index}
                    className="spark absolute inset-0 block"
                    style={
                        {
                            "--x": `${spark.x}%`,
                            "--y": `${spark.y}%`,
                            "--start": `${delay + spark.delay}ms`,
                        } as CSSProperties
                    }
                >
                    <span
                        className="spark-shape absolute top-1/2 left-1/2 block h-5 w-1.5 -translate-1/2"
                        style={{
                            background: rainbow ? `hsl(${spark.turn} 95% 68%)` : color,
                            rotate: `${Math.atan2(spark.x, -spark.y).toFixed(3)}rad`,
                            scale: spark.size,
                        }}
                    />
                </span>
            ))}
        </span>
    );
}
