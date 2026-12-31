import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, useContext, useRef, useEffect, } from "react";
import { adjust, directions } from "./geometry.js";
const Canvas = createContext(null);
export function DnDCanvas({ zoom = 1, style, ...props }) {
    const node = useRef(null);
    if (!Number.isFinite(zoom) || zoom <= 0)
        throw new RangeError("Expected positive zoom");
    return (_jsx(Canvas.Provider, { value: { zoom, node }, children: _jsx("div", { ...props, ref: node, style: {
                ...style,
                position: "relative",
                transformOrigin: "0 0",
                transform: "scale(" + zoom + ")",
            } }) }));
}
const interactive = 'input,textarea,select,button,a[href],label,summary,audio,video,[contenteditable],[data-no-drag],[role="button"],[role="link"],[role="textbox"],[tabindex]';
const arrows = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
};
export function DnDItem({ id, rect, onChange, onCommit, selected, onSelect, minWidth = 16, minHeight = 16, children, style, className, }) {
    const canvas = useContext(Canvas);
    const active = useRef(null);
    const callbacks = useRef({ onChange, onCommit });
    callbacks.current = { onChange, onCommit };
    useEffect(() => () => {
        active.current?.dispose();
        active.current = null;
    }, []);
    if (!canvas)
        throw new Error("DnDItem requires DnDCanvas");
    const { zoom, node } = canvas;
    function finish(cancel = false) {
        const g = active.current;
        if (!g)
            return;
        active.current = null;
        g.dispose();
        if (cancel)
            callbacks.current.onChange(g.start);
        else
            callbacks.current.onCommit?.(g.last);
    }
    function publish(next) {
        const g = active.current;
        if (!g)
            return;
        const p = g.last;
        if (p.x === next.x &&
            p.y === next.y &&
            p.width === next.width &&
            p.height === next.height)
            return;
        g.last = next;
        callbacks.current.onChange(next);
    }
    function down(e) {
        if (active.current || !e.isPrimary || e.button !== 0)
            return;
        const el = e.currentTarget, target = e.target;
        const d = directions.find((dir) => target.parentElement === el &&
            target.getAttribute("data-resize") === dir) || "";
        const control = target.closest(interactive);
        if (control && control !== el && el.contains(control))
            return;
        e.preventDefault();
        const pid = e.pointerId;
        el.setPointerCapture(pid);
        el.focus({ preventScroll: true });
        const root = node.current;
        const point = (x, y) => {
            const b = root.getBoundingClientRect();
            return [
                (x - b.left) / zoom + root.scrollLeft,
                (y - b.top) / zoom + root.scrollTop,
            ];
        };
        let x = e.clientX, y = e.clientY;
        const [sx, sy] = point(x, y);
        function update() {
            const [cx, cy] = point(x, y);
            publish(adjust(rect, d, cx - sx, cy - sy, minWidth, minHeight));
        }
        const controller = new AbortController();
        const options = { signal: controller.signal };
        el.addEventListener("pointermove", (ev) => {
            if (ev.pointerId === pid) {
                x = ev.clientX;
                y = ev.clientY;
                update();
            }
        }, options);
        el.addEventListener("pointerup", (ev) => {
            if (ev.pointerId === pid) {
                x = ev.clientX;
                y = ev.clientY;
                update();
                finish();
            }
        }, options);
        for (const event of ["pointercancel", "lostpointercapture"])
            el.addEventListener(event, (ev) => {
                if (ev.pointerId === pid)
                    finish(true);
            }, options);
        window.addEventListener("scroll", update, { ...options, capture: true });
        window.addEventListener("blur", () => finish(true), options);
        window.addEventListener("keydown", (ev) => {
            if (ev.key === "Escape") {
                ev.preventDefault();
                finish(true);
            }
        }, options);
        active.current = {
            start: rect,
            last: rect,
            pointer: pid,
            dispose() {
                controller.abort();
                if (el.hasPointerCapture(pid))
                    el.releasePointerCapture(pid);
            },
        };
        onSelect?.(id);
    }
    function key(e) {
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
            active.current = { start: rect, last: rect, dispose() { } };
            onSelect?.(id);
        }
        const [x, y] = arrows[e.key], step = e.shiftKey ? 10 : 1;
        publish(adjust(active.current.last, e.altKey ? "se" : "", x * step, y * step, minWidth, minHeight));
    }
    return (_jsxs("div", { role: "group", "aria-label": String(id), tabIndex: 0, className: className, "data-selected": !!selected, onPointerDown: down, onKeyDown: key, onKeyUp: (e) => {
            if (e.key.startsWith("Arrow") && active.current?.pointer === undefined)
                finish();
        }, onBlur: (e) => {
            if (e.target === e.currentTarget &&
                active.current?.pointer === undefined)
                finish(true);
        }, style: {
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
        }, children: [children, selected &&
                directions.map((d) => (_jsx("span", { "data-resize": d, "aria-hidden": true, style: {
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
                    } }, d)))] }));
}
