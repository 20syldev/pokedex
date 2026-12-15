import { toPng } from "html-to-image";

// Transparent 1x1 PNG, stands in for an artwork that cannot be fetched so the export still completes
const BLANK_IMAGE =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

/**
 * Tells whether the browser is Safari, which needs a second render pass to embed images and fonts.
 *
 * @returns True for desktop and iOS Safari, false for Chromium and Firefox
 */
function isSafari(): boolean {
    return /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
}

/**
 * Renders a DOM node to a PNG data URL.
 *
 * Waits for the images and the web fonts first. An image that fails to load is replaced by a blank
 * one, so a flaky network costs an artwork and not the whole export. Rejects on a real failure
 * (canvas too large, blocked font), and the caller announces it.
 *
 * @param node - The element to capture, it must be laid out (not display none)
 * @returns A data URL of a PNG at twice the CSS size
 */
export async function renderCardImage(node: HTMLElement): Promise<string> {
    const images = Array.from(node.querySelectorAll("img"));

    await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
    await document.fonts.ready;

    const options = { pixelRatio: 2, cacheBust: false, imagePlaceholder: BLANK_IMAGE };

    // Safari drops images and fonts on the first pass, the second one has them cached
    if (isSafari()) await toPng(node, options);

    return toPng(node, options);
}

/**
 * Saves a data URL as a file through a temporary link.
 *
 * @param dataUrl - Data URL to save
 * @param filename - Name proposed to the user, with its extension
 */
export function downloadDataUrl(dataUrl: string, filename: string): void {
    const link = document.createElement("a");

    link.href = dataUrl;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
}
