/**
 * Offers a text as a file download, through a temporary object URL and link.
 *
 * Works in the browser only and never leaves the page. The link is removed and the URL released
 * right after the click.
 *
 * @param filename - Name proposed by the browser save dialog
 * @param text - File content
 * @param type - MIME type of the file, JSON by default
 */
export function downloadText(
    filename: string,
    text: string,
    type: string = "application/json",
): void {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    link.hidden = true;

    document.body.append(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}
