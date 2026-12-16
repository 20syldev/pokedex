import { describe, expect, it } from "vitest";

import { centerOn, clampCamera, isInView, isUnder, markOffset, nearestTo } from "@/lib/camera";

// A world larger than the view on both axes
const world = { width: 2000, height: 1500 };
const view = { width: 400, height: 300 };

describe("clampCamera", () => {
    it("keeps the view inside the world", () => {
        expect(clampCamera({ x: -50, y: 9999 }, view, world)).toEqual({ x: 0, y: 1200 });
        expect(clampCamera({ x: 10.4, y: 10.6 }, view, world)).toEqual({ x: 10, y: 11 });
    });

    it("centers a world smaller than the view", () => {
        expect(clampCamera({ x: 0, y: 0 }, { width: 2400, height: 300 }, world).x).toBe(-200);
    });
});

describe("centerOn", () => {
    it("puts the point in the middle unless an edge stops it", () => {
        expect(centerOn({ x: 1000, y: 750 }, view, world)).toEqual({ x: 800, y: 600 });
        expect(centerOn({ x: 20, y: 750 }, view, world)).toEqual({ x: 0, y: 600 });
    });
});

describe("isInView", () => {
    const shown = { x: 100, y: 100, ...view };

    it("keeps a distance from the edges", () => {
        expect(isInView({ x: 110, y: 200 }, shown)).toBe(true);
        expect(isInView({ x: 110, y: 200 }, shown, 36)).toBe(false);
        expect(isInView({ x: 501, y: 200 }, shown)).toBe(false);
    });
});

describe("nearestTo", () => {
    it("finds the closest point", () => {
        const points = [
            { x: 0, y: 0 },
            { x: 10, y: 10 },
        ];

        expect(nearestTo(points, { x: 9, y: 9 })).toBe(points[1]);
        expect(nearestTo([], { x: 0, y: 0 })).toBeUndefined();
    });
});

describe("isUnder", () => {
    const panels = [{ x: 8, y: 8, width: 180, height: 40 }];

    it("tells a spot hidden by a panel", () => {
        expect(isUnder({ x: 100, y: 70 }, { x: 0, y: 0 }, 36, panels)).toBe(true);
        expect(isUnder({ x: 600, y: 470 }, { x: 500, y: 400 }, 36, panels)).toBe(true);
    });

    it("leaves a spot beside the panels, or under a hidden one", () => {
        expect(isUnder({ x: 259, y: 114 }, { x: 0, y: 0 }, 36, panels)).toBe(false);
        expect(isUnder({ x: 100, y: 70 }, { x: 0, y: 0 }, 36, [{ ...panels[0], width: 0 }])).toBe(
            false,
        );
    });
});

describe("markOffset", () => {
    it("moves the mark by its own size for one view travelled", () => {
        expect(markOffset({ x: 0, y: 0 }, view, world)).toBe("0% 0%");
        expect(markOffset({ x: 400, y: 150 }, view, world)).toBe("100% 50%");
    });

    it("stays put before the view is measured or when the world is smaller", () => {
        expect(markOffset({ x: 9, y: 9 }, { width: 0, height: 0 }, world)).toBe("0% 0%");
        expect(markOffset({ x: -200, y: 0 }, { width: 2400, height: 300 }, world)).toBe("0% 0%");
    });
});
