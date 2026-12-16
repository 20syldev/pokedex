export interface Point {
    x: number;
    y: number;
}

export interface Size {
    width: number;
    height: number;
}

export interface View extends Point, Size {}

export interface Box extends Point, Size {}

/**
 * Keeps one axis of the camera inside the world, and centers a world smaller than the view.
 *
 * @param position - Wanted left or top edge of the view
 * @param view - Width or height of the view
 * @param world - Width or height of the world
 * @returns The allowed edge
 */
function clampAxis(position: number, view: number, world: number): number {
    if (view >= world) return Math.round((world - view) / 2);

    return Math.round(Math.max(0, Math.min(position, world - view)));
}

/**
 * Keeps the camera inside the world.
 *
 * @param camera - Wanted top left corner of the view, in world units
 * @param view - Size of the view
 * @param world - Size of the world
 * @returns The closest allowed corner, in whole units
 */
export function clampCamera(camera: Point, view: Size, world: Size): Point {
    return {
        x: clampAxis(camera.x, view.width, world.width),
        y: clampAxis(camera.y, view.height, world.height),
    };
}

/**
 * Puts a point of the world in the middle of the view, as far as the edges allow.
 *
 * @param point - Point to show
 * @param view - Size of the view
 * @param world - Size of the world
 * @returns The camera corner
 */
export function centerOn(point: Point, view: Size, world: Size): Point {
    return clampCamera({ x: point.x - view.width / 2, y: point.y - view.height / 2 }, view, world);
}

/**
 * Places the mark of the view on a plan of the world. The mark is as large as the share of the world
 * in view, so its move is written as a share of its own size.
 *
 * @param camera - Top left corner of the view
 * @param view - Size of the view
 * @param world - Size of the world
 * @returns The value of the CSS translate property
 */
export function markOffset(camera: Point, view: Size, world: Size): string {
    const share = (position: number, size: number, total: number) =>
        size > 0 ? (Math.max(0, position) / Math.min(size, total)) * 100 : 0;

    return `${share(camera.x, view.width, world.width)}% ${share(camera.y, view.height, world.height)}%`;
}

/**
 * Tells whether a point is in the view, at some distance from its edges.
 *
 * @param point - Point of the world
 * @param view - Visible part of the world
 * @param margin - Distance to keep from every edge
 * @returns True when the point is inside
 */
export function isInView(point: Point, view: View, margin = 0): boolean {
    return (
        point.x >= view.x + margin &&
        point.x <= view.x + view.width - margin &&
        point.y >= view.y + margin &&
        point.y <= view.y + view.height - margin
    );
}

/**
 * Tells whether a square around a point lies under one of the panels drawn over the view.
 *
 * @param point - Point of the world, the middle of the square
 * @param view - Top left corner of the view
 * @param half - Half the side of the square
 * @param panels - Boxes of the panels, from the top left corner of the view, empty when hidden
 * @returns True when the square and a panel overlap
 */
export function isUnder(point: Point, view: Point, half: number, panels: readonly Box[]): boolean {
    const x = point.x - view.x;
    const y = point.y - view.y;

    return panels.some(
        (panel) =>
            panel.width > 0 &&
            x + half > panel.x &&
            x - half < panel.x + panel.width &&
            y + half > panel.y &&
            y - half < panel.y + panel.height,
    );
}

/**
 * Finds the point closest to another one.
 *
 * @param points - Candidates
 * @param from - Point to measure from
 * @returns The closest candidate, undefined when there is none
 */
export function nearestTo<T extends Point>(points: readonly T[], from: Point): T | undefined {
    let best: T | undefined;
    let shortest = Infinity;

    for (const point of points) {
        const distance = Math.hypot(point.x - from.x, point.y - from.y);

        if (distance < shortest) {
            best = point;
            shortest = distance;
        }
    }

    return best;
}
