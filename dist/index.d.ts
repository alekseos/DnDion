import { type CSSProperties, type ReactNode } from "react";
import { type Rect } from "./geometry.js";
export type { Rect };
type Base = {
    children?: ReactNode;
    className?: string;
    style?: CSSProperties;
};
export type DnDCanvasProps = Base & {
    zoom?: number;
};
export declare function DnDCanvas({ zoom, style, ...props }: DnDCanvasProps): import("react").JSX.Element;
export type DnDItemProps<T extends string | number = string> = Base & {
    id: T;
    rect: Rect;
    onChange: (rect: Rect) => void;
    onCommit?: (rect: Rect) => void;
    selected?: boolean;
    onSelect?: (id: T) => void;
    minWidth?: number;
    minHeight?: number;
};
export declare function DnDItem<T extends string | number>({ id, rect, onChange, onCommit, selected, onSelect, minWidth, minHeight, children, style, className, }: DnDItemProps<T>): import("react").JSX.Element;
