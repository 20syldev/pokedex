import { describe, expect, it } from "vitest";

import { borderTrees, isFree, SPOT_SPACING, SPOTS, WORLD, ZONES } from "@/lib/meadowMap";

describe("SPOTS", () => {
    it("fills the zones, with ids that are their index", () => {
        const wanted = ZONES.reduce((sum, zone) => sum + zone.count, 0);

        expect(SPOTS.length).toBeGreaterThanOrEqual(wanted - 4);
        expect(SPOTS.every((spot, index) => spot.id === index)).toBe(true);
    });

    it("stand on free ground inside the map, apart from each other", () => {
        for (const spot of SPOTS) {
            expect(isFree(spot, 30)).toBe(true);
            expect(spot.x).toBeLessThan(WORLD.width);
            expect(spot.y).toBeLessThan(WORLD.height);

            for (const other of SPOTS.slice(spot.id + 1)) {
                expect(Math.hypot(other.x - spot.x, other.y - spot.y)).toBeGreaterThanOrEqual(
                    SPOT_SPACING,
                );
            }
        }
    });
});

describe("borderTrees", () => {
    it("never cover a spot and are the same on every call", () => {
        const trees = borderTrees();

        expect(borderTrees()).toEqual(trees);

        for (const tree of trees) {
            expect(SPOTS.some((spot) => Math.hypot(spot.x - tree.x, spot.y - tree.y) < 60)).toBe(
                false,
            );
        }
    });
});
