import { useEffect, useState } from "react";

/**
 * Waits for an image to be downloaded and decoded, so an animation can hold until there is something to show.
 *
 * A failed or very slow image counts as ready after the timeout, the animation never blocks.
 *
 * @param src - Address of the image
 * @param timeout - Longest wait in milliseconds
 * @returns True once the image can be painted or the wait is over
 */
export function useImageReady(src: string, timeout = 2500): boolean {
    const [readySrc, setReadySrc] = useState<string | null>(null);

    useEffect(() => {
        let live = true;

        const done = () => {
            if (live) setReadySrc(src);
        };

        const image = new window.Image();
        const timer = window.setTimeout(done, timeout);

        image.src = src;
        image.decode().then(done, done);

        return () => {
            live = false;
            window.clearTimeout(timer);
        };
    }, [src, timeout]);

    return readySrc === src;
}
