export type Rect = {
    x: number;
    y: number;
    width: number;
    height: number;
};
export declare const directions: readonly ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
export type Direction = (typeof directions)[number] | "";
export declare function adjust(r: Rect, d: Direction, dx: number, dy: number, minW: number, minH: number): Rect;
