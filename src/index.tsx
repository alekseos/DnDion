import {
  createContext,
  useContext,
  useRef,
  useEffect,
  type CSSProperties,
  type ReactNode,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import { adjust, directions, type Direction, type Rect } from "./geometry.js";
export type { Rect };
type Base = { children?: ReactNode; className?: string; style?: CSSProperties };
export type DnDCanvasProps = Base & { zoom?: number };
const Canvas = createContext<{
  zoom: number;
  node: { current: HTMLDivElement | null };
} | null>(null);
export function DnDCanvas({ zoom = 1, style, ...props }: DnDCanvasProps) {
  const node = useRef<HTMLDivElement>(null);
  if (!Number.isFinite(zoom) || zoom <= 0)
    throw new RangeError("Expected positive zoom");
  return (
    <Canvas.Provider value={{ zoom, node }}>
      <div
        {...props}
        ref={node}
        style={{
          ...style,
          position: "relative",
          transformOrigin: "0 0",
          transform: "scale(" + zoom + ")",
        }}
      />
    </Canvas.Provider>
  );
}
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
const interactive =
  'input,textarea,select,button,a[href],label,summary,audio,video,[contenteditable],[data-no-drag],[role="button"],[role="link"],[role="textbox"],[tabindex]';
type Gesture = {
  start: Rect;
  last: Rect;
  pointer?: number;
  dispose: () => void;
};
const arrows: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
export function DnDItem<T extends string | number>({
  id,
  rect,
  onChange,
  onCommit,
  selected,
  onSelect,
  minWidth = 16,
  minHeight = 16,
  children,
  style,
  className,
}: DnDItemProps<T>) {
  const canvas = useContext(Canvas);
  const active = useRef<Gesture | null>(null);
  const callbacks = useRef({ onChange, onCommit });
  callbacks.current = { onChange, onCommit };
  useEffect(
    () => () => {
      active.current?.dispose();
      active.current = null;
    },
    [],
  );
  if (!canvas) throw new Error("DnDItem requires DnDCanvas");
  const { zoom, node } = canvas;
  function finish(cancel = false) {
    const g = active.current;
    if (!g) return;
    active.current = null;
    g.dispose();
    if (cancel) callbacks.current.onChange(g.start);
    else callbacks.current.onCommit?.(g.last);
  }
  function publish(next: Rect) {
    const g = active.current;
    if (!g) return;
    const p = g.last;
    if (
      p.x === next.x &&
      p.y === next.y &&
      p.width === next.width &&
      p.height === next.height
    )
      return;
    g.last = next;
    callbacks.current.onChange(next);
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (active.current || !e.isPrimary || e.button !== 0) return;
    const el: HTMLDivElement = e.currentTarget,
      target = e.target as Element;
    const d =
      directions.find(
        (dir) =>
          target.parentElement === el &&
          target.getAttribute("data-resize") === dir,
      ) || "";
    const control = target.closest(interactive);
    if (control && control !== el && el.contains(control)) return;
    e.preventDefault();
    const pid = e.pointerId;
    el.setPointerCapture(pid);
    el.focus({ preventScroll: true });
    const root = node.current!;
    const point = (x: number, y: number) => {
      const b = root.getBoundingClientRect();
      return [
        (x - b.left) / zoom + root.scrollLeft,
        (y - b.top) / zoom + root.scrollTop,
      ];
    };
    let x = e.clientX,
      y = e.clientY;
    const [sx, sy] = point(x, y);
    function update() {
      const [cx, cy] = point(x, y);
      publish(adjust(rect, d, cx - sx, cy - sy, minWidth, minHeight));
    }
    const controller = new AbortController();
    const options = { signal: controller.signal };
    el.addEventListener(
      "pointermove",
      (ev) => {
        if (ev.pointerId === pid) {
          x = ev.clientX;
          y = ev.clientY;
          update();
        }
      },
      options,
    );
    el.addEventListener(
      "pointerup",
      (ev) => {
        if (ev.pointerId === pid) {
          x = ev.clientX;
          y = ev.clientY;
          update();
          finish();
        }
      },
      options,
    );
    for (const event of ["pointercancel", "lostpointercapture"] as const)
      el.addEventListener(
        event,
        (ev) => {
          if (ev.pointerId === pid) finish(true);
        },
        options,
      );
    window.addEventListener("scroll", update, { ...options, capture: true });
    window.addEventListener("blur", () => finish(true), options);
    window.addEventListener(
      "keydown",
      (ev) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          finish(true);
        }
      },
      options,
    );
    active.current = {
      start: rect,
      last: rect,
      pointer: pid,
      dispose() {
        controller.abort();
        if (el.hasPointerCapture(pid)) el.releasePointerCapture(pid);
      },
    };
    onSelect?.(id);
  }
  function key(e: KeyboardEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget || active.current?.pointer !== undefined)
      return;
    if (e.key === "Escape") {
      finish(true);
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect?.(id);
      return;
    }
    if (!Object.hasOwnProperty.call(arrows, e.key) || e.metaKey || e.ctrlKey)
      return;
    e.preventDefault();
    if (!active.current) {
      active.current = { start: rect, last: rect, dispose() {} };
      onSelect?.(id);
    }
    const [x, y] = arrows[e.key],
      step = e.shiftKey ? 10 : 1;
    publish(
      adjust(
        active.current.last,
        e.altKey ? "se" : "",
        x * step,
        y * step,
        minWidth,
        minHeight,
      ),
    );
  }
  return (
    <div
      role="group"
      aria-label={String(id)}
      tabIndex={0}
      className={className}
      data-selected={!!selected}
      onPointerDown={down}
      onKeyDown={key}
      onKeyUp={(e) => {
        if (e.key.startsWith("Arrow") && active.current?.pointer === undefined)
          finish();
      }}
      onBlur={(e) => {
        if (
          e.target === e.currentTarget &&
          active.current?.pointer === undefined
        )
          finish(true);
      }}
      style={{
        cursor: "move",
        outline: selected ? "2px solid #5254fa" : undefined,
        ...style,
        position: "absolute",
        boxSizing: "border-box",
        touchAction: "none",
        left: rect.x,
        top: rect.y,
        width: rect.width,
        height: rect.height,
      }}
    >
      {children}
      {selected &&
        directions.map((d) => (
          <span
            key={d}
            data-resize={d}
            aria-hidden
            style={{
              position: "absolute",
              zIndex: 1,
              left: d.includes("w") ? 0 : d.includes("e") ? "100%" : "50%",
              top: d.includes("n") ? 0 : d.includes("s") ? "100%" : "50%",
              transform: "translate(-50%,-50%) scale(" + 1 / zoom + ")",
              width: 12,
              height: 12,
              background: "white",
              border: "2px solid #5254fa",
              borderRadius: 4,
              boxSizing: "border-box",
              cursor: d + "-resize",
            }}
          />
        ))}
    </div>
  );
}
