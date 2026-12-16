import type { Point } from "./camera";
import { createRandom } from "./random";

export interface Oval extends Point {
    rx: number;
    ry: number;
}

/**
 * Rounds a coordinate to one decimal, enough for drawing and shorter in the page.
 *
 * @param value - Coordinate
 * @returns The rounded coordinate
 */
function tidy(value: number): number {
    return Math.round(value * 10) / 10;
}

/**
 * Smooths a line through every one of its corners (Catmull-Rom), sampled as a dense polyline.
 *
 * The same points then serve to draw a shape and to tell what stands on it.
 *
 * @param points - Corners to go through, at least two
 * @param closed - True to join the last corner back to the first
 * @param steps - Samples of each segment
 * @returns The sampled line, without repeating the first point of a closed one
 */
export function smooth(points: readonly Point[], closed: boolean, steps = 8): Point[] {
    const count = points.length;
    const at = (index: number) =>
        closed ? points[(index + count) % count] : points[Math.max(0, Math.min(count - 1, index))];
    const line: Point[] = [];

    for (let index = 0; index < (closed ? count : count - 1); index++) {
        const [a, b, c, d] = [at(index - 1), at(index), at(index + 1), at(index + 2)];

        for (let step = 0; step < steps; step++) {
            const t = step / steps;
            const blend = (p0: number, p1: number, p2: number, p3: number) =>
                0.5 *
                (2 * p1 +
                    (p2 - p0) * t +
                    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t +
                    (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);

            line.push({ x: tidy(blend(a.x, b.x, c.x, d.x)), y: tidy(blend(a.y, b.y, c.y, d.y)) });
        }
    }

    if (!closed) line.push(points[count - 1]);

    return line;
}

/**
 * Breaks every segment of a line into jagged pieces, for a rocky edge.
 *
 * @param points - Corners of the line
 * @param seed - Changes the shape, the same seed always gives the same line
 * @param amplitude - Largest move of an added point away from its segment
 * @returns The jagged line, the given corners included
 */
export function roughen(points: readonly Point[], seed: number, amplitude: number): Point[] {
    const rng = createRandom(seed);
    const line: Point[] = [points[0]];

    for (let index = 1; index < points.length; index++) {
        const from = points[index - 1];
        const to = points[index];
        const pieces = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / 34));

        for (let piece = 1; piece < pieces; piece++) {
            const t = piece / pieces;

            line.push({
                x: tidy(from.x + (to.x - from.x) * t + (rng() - 0.5) * amplitude),
                y: tidy(from.y + (to.y - from.y) * t + (rng() - 0.5) * amplitude),
            });
        }

        line.push(to);
    }

    return line;
}

/**
 * Draws an irregular round patch, a softly dented oval.
 *
 * @param oval - Center and radii
 * @param seed - Changes the shape
 * @param wobble - Share of the radius a corner can move in or out
 * @returns The outline, smoothed
 */
export function blob(oval: Oval, seed: number, wobble = 0.18): Point[] {
    const rng = createRandom(seed);
    const corners = Array.from({ length: 12 }, (_, index) => {
        const angle = ((index + rng() * 0.5) / 12) * Math.PI * 2;
        const reach = 1 + (rng() - 0.5) * 2 * wobble;

        return {
            x: oval.x + Math.cos(angle) * oval.rx * reach,
            y: oval.y + Math.sin(angle) * oval.ry * reach,
        };
    });

    return smooth(corners, true, 6);
}

/**
 * Writes a sampled line as SVG path data.
 *
 * @param points - Points of the line
 * @param closed - True to close the shape
 * @returns The path data
 */
export function toPath(points: readonly Point[], closed = true): string {
    const data = points.map(({ x, y }, index) => `${index ? "L" : "M"}${tidy(x)} ${tidy(y)}`);

    return `${data.join("")}${closed ? "Z" : ""}`;
}

/**
 * Tells whether a point is inside a closed shape.
 *
 * @param point - Point to test
 * @param polygon - Outline of the shape
 * @returns True when inside
 */
export function isInPolygon(point: Point, polygon: readonly Point[]): boolean {
    let inside = false;

    for (let index = 0, last = polygon.length - 1; index < polygon.length; last = index++) {
        const a = polygon[index];
        const b = polygon[last];

        if (a.y > point.y === b.y > point.y) continue;
        if (point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }

    return inside;
}

/**
 * Measures the distance from a point to a line made of segments.
 *
 * @param point - Point to measure from
 * @param line - Corners of the line, at least two
 * @returns The shortest distance
 */
export function distanceToLine(point: Point, line: readonly Point[]): number {
    let shortest = Infinity;

    for (let index = 1; index < line.length; index++) {
        const from = line[index - 1];
        const to = line[index];
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const length = dx * dx + dy * dy;
        const along = length
            ? Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / length))
            : 0;

        shortest = Math.min(
            shortest,
            Math.hypot(point.x - from.x - dx * along, point.y - from.y - dy * along),
        );
    }

    return shortest;
}

/**
 * Tells whether a point is inside a closed shape grown by a margin.
 *
 * @param point - Point to test
 * @param polygon - Outline of the shape
 * @param margin - Room to keep around it
 * @returns True when inside or closer than the margin
 */
export function isNearPolygon(point: Point, polygon: readonly Point[], margin: number): boolean {
    return isInPolygon(point, polygon) || distanceToLine(point, [...polygon, polygon[0]]) < margin;
}

/**
 * Tells whether a point is inside an oval grown by a margin.
 *
 * @param point - Point to test
 * @param oval - Center and radii
 * @param margin - Added to both radii
 * @returns True when inside
 */
export function isInOval(point: Point, oval: Oval, margin = 0): boolean {
    const x = (point.x - oval.x) / (oval.rx + margin);
    const y = (point.y - oval.y) / (oval.ry + margin);

    return x * x + y * y <= 1;
}
