import { type PointerEvent as Pointer, type KeyboardEvent as Key } from "react";
type Id = string | number;
export type DragEvent<T extends Id = Id> = {
    id: T;
    delta: {
        x: number;
        y: number;
    };
    overId: string | null;
};
type Handler<T extends Id> = (event: DragEvent<T>) => void;
export type DraggableOptions<T extends Id = Id> = {
    id: T;
    onDragStart?: Handler<T>;
    onDragMove?: Handler<T>;
    onDragEnd?: Handler<T>;
    onDragCancel?: Handler<T>;
};
export declare function useDraggable<T extends Id>(options: DraggableOptions<T>): {
    listeners: {
        onPointerDown: (e: Pointer<HTMLElement>) => void;
        onKeyDown: (e: Key<HTMLElement>) => void;
        onDragStart: (e: React.DragEvent<HTMLElement>) => void;
    };
    attributes: {
        tabIndex: number;
        role: string;
        "aria-pressed": boolean;
        "aria-roledescription": string;
    };
    isDragging: boolean;
};
export {};
