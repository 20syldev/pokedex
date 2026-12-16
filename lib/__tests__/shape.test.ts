import { describe, expect, it } from "vitest";

import {
    blob,
    distanceToLine,
    isInOval,
    isInPolygon,
    isNearPolygon,
    roughen,
    smooth,
    toPath,
} from "@/lib/shape";

// A square of side 100 from the origin
const square = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
    { x: 0, y: 100 },
];

describe("smooth", () => {
    it("goes through every corner", () => {
        const line = smooth(square, true, 4);

        expect(line).toHaveLength(16);
        expect([line[0], line[4], line[8], line[12]]).toEqual(square);
    });

    it("keeps both ends of an open line", () => {
        const line = smooth(square, false, 4);

        expect(line).toHaveLength(13);
        expect(line.at(-1)).toEqual(square.at(-1));
    });
});

describe("roughen", () => {
    it("adds jagged points near the line, the same every time", () => {
        const line = roughen(square.slice(0, 2), 3, 10);

        expect(line.length).toBeGreaterThan(2);
        expect(line).toEqual(roughen(square.slice(0, 2), 3, 10));

        for (const point of line) expect(Math.abs(point.y)).toBeLessThanOrEqual(5);
    });
});

describe("blob", () => {
    it("stays around its oval", () => {
        const oval = { x: 500, y: 400, rx: 200, ry: 100 };

        for (const point of blob(oval, 4, 0.1)) {
            expect(isInOval(point, oval, 40)).toBe(true);
            expect(isInOval(point, oval, -30)).toBe(false);
        }
    });
});

describe("tests of position", () => {
    it("tells the inside of a shape and its surroundings", () => {
        expect(isInPolygon({ x: 50, y: 50 }, square)).toBe(true);
        expect(isInPolygon({ x: 150, y: 50 }, square)).toBe(false);
        expect(isNearPolygon({ x: 108, y: 50 }, square, 10)).toBe(true);
        expect(isNearPolygon({ x: 120, y: 50 }, square, 10)).toBe(false);
        expect(distanceToLine({ x: 50, y: 30 }, square.slice(0, 2))).toBe(30);
    });

    it("writes a path", () => {
        expect(toPath(square.slice(0, 3))).toBe("M0 0L100 0L100 100Z");
        expect(toPath(square.slice(0, 2), false)).toBe("M0 0L100 0");
    });
});
