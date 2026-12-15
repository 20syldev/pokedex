export interface Rgb {
    r: number;
    g: number;
    b: number;
}

/**
 * Parses a 3 or 6 digit hexadecimal colour ("#dc0a2d" or "#fff").
 *
 * @param hex - Colour with a leading hash, case insensitive
 * @returns The 0-255 channels, or null when the string is not a valid hex colour
 */
export function parseHex(hex: string): Rgb | null {
    const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());

    if (!match) return null;

    const digits =
        match[1].length === 3
            ? match[1]
                  .split("")
                  .map((digit) => digit + digit)
                  .join("")
            : match[1];

    return {
        r: parseInt(digits.slice(0, 2), 16),
        g: parseInt(digits.slice(2, 4), 16),
        b: parseInt(digits.slice(4, 6), 16),
    };
}

/**
 * Formats channels as a lowercase six digit hexadecimal colour.
 *
 * @param rgb - Channels in the 0-255 range, rounded and clamped before formatting
 * @returns The colour as "#rrggbb"
 */
export function toHex(rgb: Rgb): string {
    const channel = (value: number) =>
        Math.min(255, Math.max(0, Math.round(value)))
            .toString(16)
            .padStart(2, "0");

    return `#${channel(rgb.r)}${channel(rgb.g)}${channel(rgb.b)}`;
}

/**
 * Computes the WCAG relative luminance of a colour.
 *
 * @param rgb - Channels in the 0-255 range, interpreted as sRGB
 * @returns A value between 0 (black) and 1 (white)
 */
export function luminance(rgb: Rgb): number {
    const linear = (value: number) => {
        const unit = value / 255;

        return unit <= 0.04045 ? unit / 12.92 : Math.pow((unit + 0.055) / 1.055, 2.4);
    };

    return 0.2126 * linear(rgb.r) + 0.7152 * linear(rgb.g) + 0.0722 * linear(rgb.b);
}

/**
 * Computes the WCAG contrast ratio between two opaque colours.
 *
 * @param a - First hexadecimal colour
 * @param b - Second hexadecimal colour, order does not matter
 * @returns A ratio from 1 to 21, or NaN when one of the colours cannot be parsed
 */
export function contrastRatio(a: string, b: string): number {
    const first = parseHex(a);
    const second = parseHex(b);

    if (!first || !second) return NaN;

    const [light, dark] = [luminance(first), luminance(second)].sort((x, y) => y - x);

    return (light + 0.05) / (dark + 0.05);
}

/**
 * Mixes two colours in sRGB like CSS color-mix(in srgb, top amount, base).
 *
 * @param top - Hexadecimal colour that takes the given share
 * @param base - Hexadecimal colour that takes the remaining share
 * @param amount - Share of the top colour between 0 and 1
 * @returns The mixed colour as "#rrggbb", or the top colour string when a colour cannot be parsed
 */
export function mix(top: string, base: string, amount: number): string {
    const first = parseHex(top);
    const second = parseHex(base);

    if (!first || !second) return top;

    return toHex({
        r: first.r * amount + second.r * (1 - amount),
        g: first.g * amount + second.g * (1 - amount),
        b: first.b * amount + second.b * (1 - amount),
    });
}
