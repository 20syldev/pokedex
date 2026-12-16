import { describe, expect, it } from "vitest";

import {
    borderTrees,
    FACES,
    isFree,
    PLACES,
    SPOT_SPACING,
    SPOTS,
    TRAIL_HALF,
    TRAILS,
    WATERS,
    WORLD,
    ZONES,
} from "@/lib/meadowMap";
import { distanceToLine, isInPolygon } from "@/lib/shape";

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

describe("landscape", () => {
    it("keeps every spot off the water, the rock faces and the trails", () => {
        for (const spot of SPOTS) {
            expect([...WATERS, ...FACES].some((shape) => isInPolygon(spot, shape))).toBe(false);
            expect(TRAILS.every((trail) => distanceToLine(spot, trail) >= TRAIL_HALF)).toBe(true);
        }
    });

    it("names places inside the map", () => {
        expect(new Set(PLACES.map((place) => place.id)).size).toBe(PLACES.length);

        for (const place of PLACES) {
            expect(place.x).toBeGreaterThan(0);
            expect(place.x).toBeLessThan(WORLD.width);
            expect(place.y).toBeGreaterThan(0);
            expect(place.y).toBeLessThan(WORLD.height);
        }
    });
});
