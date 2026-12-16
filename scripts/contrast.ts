import { readFileSync } from "node:fs";

import { contrastRatio, mix } from "../lib/contrast.ts";

interface Check {
    theme: string;
    label: string;
    ratio: number;
    min: number;
}

/**
 * Extracts the hexadecimal custom properties declared in a CSS block.
 *
 * @param css - Full stylesheet text
 * @param selector - Selector that opens the block, matched at the start of a line
 * @returns A map of property name (without the leading dashes) to its hex value
 */
function readBlock(css: string, selector: string): Record<string, string> {
    const start = css.indexOf(`\n${selector} {`);

    if (start === -1) throw new Error(`Block not found: ${selector}`);

    const end = css.indexOf("\n}", start);
    const tokens: Record<string, string> = {};

    for (const match of css.slice(start, end).matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{3,6});/g)) {
        tokens[match[1]] = match[2];
    }

    return tokens;
}

/**
 * Reads the type palette declared in the static theme block.
 *
 * @param css - Full stylesheet text
 * @returns Fill and on-fill colours of every Pokemon type
 */
function readTypes(css: string): Record<string, { fill: string; on: string }> {
    const fills = [...css.matchAll(/--color-type-([a-z]+):\s*(#[0-9a-fA-F]{6});/g)];
    const types: Record<string, { fill: string; on: string }> = {};

    for (const [, name, fill] of fills) {
        const on = new RegExp(`--color-on-type-${name}:\\s*(#[0-9a-fA-F]{6});`).exec(css);

        if (!on) throw new Error(`Missing on-type colour for ${name}`);

        types[name] = { fill, on: on[1] };
    }

    return types;
}

/**
 * Builds every contrast check of one theme: text pairs at 4.5, interface pairs at 3.
 *
 * @param theme - Theme name used in the report
 * @param t - Semantic tokens of the theme
 * @param types - Type palette shared by both themes
 * @returns The list of checks with their measured ratio and required minimum
 */
function buildChecks(
    theme: string,
    t: Record<string, string>,
    types: Record<string, { fill: string; on: string }>,
): Check[] {
    const checks: Check[] = [];
    const add = (label: string, a: string, b: string, min: number) =>
        checks.push({ theme, label, ratio: contrastRatio(a, b), min });

    add("foreground on background", t.foreground, t.background, 4.5);
    add("foreground on card", t.foreground, t.card, 4.5);
    add("card-foreground on card", t["card-foreground"], t.card, 4.5);
    add("popover-foreground on popover", t["popover-foreground"], t.popover, 4.5);
    add("primary-foreground on primary", t["primary-foreground"], t.primary, 4.5);
    add("secondary-foreground on secondary", t["secondary-foreground"], t.secondary, 4.5);
    add("muted-foreground on background", t["muted-foreground"], t.background, 4.5);
    add("muted-foreground on card", t["muted-foreground"], t.card, 4.5);
    add("muted-foreground on muted", t["muted-foreground"], t.muted, 4.5);
    add("muted-foreground on secondary", t["muted-foreground"], t.secondary, 4.5);
    add("accent-foreground on accent", t["accent-foreground"], t.accent, 4.5);
    add("destructive-foreground on destructive", t["destructive-foreground"], t.destructive, 4.5);
    add("primary-text on background", t["primary-text"], t.background, 4.5);
    add("primary-text on card", t["primary-text"], t.card, 4.5);
    add("destructive-text on background", t["destructive-text"], t.background, 4.5);
    add("destructive-text on card", t["destructive-text"], t.card, 4.5);
    add("success on background", t.success, t.background, 4.5);
    add("success on card", t.success, t.card, 4.5);
    add("warning on background", t.warning, t.background, 4.5);
    add("warning on card", t.warning, t.card, 4.5);
    add("shell-foreground on shell-top", t["shell-foreground"], t["shell-top"], 4.5);
    add("shell-foreground on shell-mid", t["shell-foreground"], t["shell-mid"], 4.5);
    add("shell-foreground on shell-bottom", t["shell-foreground"], t["shell-bottom"], 4.5);
    add(
        "shell-foreground on shell-top with gloss",
        t["shell-foreground"],
        mix("#ffffff", t["shell-top"], 0.1),
        4.5,
    );
    add("shell-top on white chip (red text)", t["shell-top"], "#ffffff", 4.5);

    add("input border on background", t.input, t.background, 3);
    add("input border on card", t.input, t.card, 3);
    add("ring on background", t.ring, t.background, 3);
    add("ring on card", t.ring, t.card, 3);
    add("ring on popover", t.ring, t.popover, 3);
    add("ring-inverse on shell-top", t["ring-inverse"], t["shell-top"], 3);
    add("ring-inverse on shell-bottom", t["ring-inverse"], t["shell-bottom"], 3);
    add("ring on primary (focused button edge)", t.ring, t.primary, 3);
    add("primary on background (button edge)", t.primary, t.background, 3);
    add("primary on card (button edge)", t.primary, t.card, 3);

    // Hover and pressed fills, the same mixes as the theme block of globals.css
    for (const [name, share] of [
        ["hover", 0.86],
        ["press", 0.74],
    ] as const) {
        for (const tone of ["primary", "destructive"]) {
            const fill = mix(t[tone], "#000000", share);

            add(`${tone}-foreground on ${tone}-${name}`, t[`${tone}-foreground`], fill, 4.5);
        }
    }

    const pressed = mix(t.secondary, t.foreground, 0.93);

    add("foreground on secondary-press", t.foreground, pressed, 4.5);
    add("muted-foreground on secondary-press", t["muted-foreground"], pressed, 4.5);
    add(
        "muted-foreground on secondary-hover",
        t["muted-foreground"],
        mix(t.secondary, t.foreground, 0.95),
        4.5,
    );

    // Trainer card: both ends of the face, the panel and the pastel title band
    for (const surface of ["trainer-face-from", "trainer-face-to", "trainer-panel"]) {
        add(`trainer-ink on ${surface}`, t["trainer-ink"], t[surface], 4.5);
        add(`trainer-soft on ${surface}`, t["trainer-soft"], t[surface], 4.5);
        add(`ring on ${surface}`, t.ring, t[surface], 3);
    }

    add("trainer-panel on trainer-ink (card button)", t["trainer-panel"], t["trainer-ink"], 4.5);

    // Band colors of the logo, fixed in both themes
    for (const band of ["#fa97a8", "#efa1d4", "#bdb0e7"]) {
        add(`logo-ink on ${band}`, "#2c1b33", band, 4.5);
    }

    for (let i = 1; i <= 5; i += 1) {
        add(`chart-${i} on card`, t[`chart-${i}`], t.card, 3);
        add(`chart-${i} on background`, t[`chart-${i}`], t.background, 3);
    }

    for (const [name, { fill, on }] of Object.entries(types)) {
        const tint = mix(fill, t.card, 0.22);

        add(`on-type-${name} on type-${name}`, on, fill, 4.5);
        add(`type-text-${name} on card`, t[`type-text-${name}`], t.card, 4.5);
        add(`type-text-${name} on background`, t[`type-text-${name}`], t.background, 4.5);
        add(`foreground on ${name} tint`, t.foreground, tint, 4.5);
        add(`muted-foreground on ${name} tint`, t["muted-foreground"], tint, 4.5);
        add(`ring on-type on hero ${name}`, on, fill, 3);
        add(`on-type on hero ${name} dark end`, on, mix(fill, "#000000", 0.8), 4.5);
    }

    return checks;
}

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const types = readTypes(css);
const checks = [
    ...buildChecks("light", readBlock(css, ":root"), types),
    ...buildChecks("dark", readBlock(css, ".dark"), types),
];
const failures = checks.filter((check) => !(check.ratio >= check.min));

for (const check of failures) {
    console.error(
        `FAIL [${check.theme}] ${check.label}: ${check.ratio.toFixed(2)} (needs ${check.min})`,
    );
}

console.log(`${checks.length - failures.length}/${checks.length} contrast checks pass`);
process.exit(failures.length === 0 ? 0 : 1);
