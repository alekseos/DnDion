import { useEffect, useRef, useState, } from "react";
const keys = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
};
const controls = 'input,textarea,select,button,a[href],label,summary,audio,video,[contenteditable],[data-no-drag],[role="button"],[role="link"],[role="textbox"],[tabindex]';
let busy = false;
function preventClick() {
    const controller = new AbortController(), options = { capture: true, signal: controller.signal };
    const stop = () => controller.abort();
    window.addEventListener("click", (e) => {
        if (e.detail) {
            e.preventDefault();
            e.stopImmediatePropagation();
            stop();
        }
    }, options);
    window.addEventListener("pointerdown", stop, options);
    setTimeout(stop, 400);
}
export function useDraggable(options) {
    const [isDragging, setDragging] = useState(false);
    const latest = useRef(options);
    latest.current = options;
    const cleanup = useRef(() => { });
    useEffect(() => () => cleanup.current(), []);
    function begin(el, p) {
        if (busy)
            return;
        busy = true;
        const controller = new AbortController(), signal = controller.signal, capture = { signal, capture: true };
        const { id } = options, b = el.getBoundingClientRect();
        const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
        const pointer = p?.pointerId, touch = p?.pointerType === "touch";
        const sx = p?.clientX ?? 0, sy = p?.clientY ?? 0, time = performance.now();
        let live = false, x = 0, y = 0;
        function event() {
            const hit = document
                .elementsFromPoint(cx + x, cy + y)
                .find((n) => !el.contains(n));
            const zone = hit?.closest("[data-dnd-drop]");
            return {
                id,
                delta: { x, y },
                overId: zone?.getAttribute("data-dnd-drop") ?? null,
            };
        }
        function activate() {
            live = true;
            setDragging(true);
            latest.current.onDragStart?.(event());
        }
        function dispose() {
            controller.abort();
            busy = false;
            cleanup.current = () => { };
            if (pointer !== undefined && el.hasPointerCapture(pointer))
                el.releasePointerCapture(pointer);
        }
        cleanup.current = dispose;
        function finish(cancel) {
            if (signal.aborted)
                return;
            dispose();
            if (!live)
                return;
            setDragging(false);
            if (pointer !== undefined)
                preventClick();
            if (cancel)
                latest.current.onDragCancel?.(event());
            else
                latest.current.onDragEnd?.(event());
        }
        const cancel = () => finish(true);
        window.addEventListener("blur", cancel, { signal });
        window.addEventListener("pointerdown", cancel, capture);
        window.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                e.preventDefault();
                cancel();
                return;
            }
            if (pointer !== undefined)
                return;
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (!e.repeat)
                    finish(false);
                return;
            }
            if (!Object.prototype.hasOwnProperty.call(keys, e.key))
                return;
            e.preventDefault();
            const [dx, dy] = keys[e.key], step = e.shiftKey ? 40 : 10;
            x += dx * step;
            y += dy * step;
            latest.current.onDragMove?.(event());
        }, capture);
        if (pointer === undefined) {
            el.addEventListener("blur", cancel, { signal });
            activate();
            return;
        }
        window.addEventListener("pointermove", (e) => {
            if (e.pointerId !== pointer)
                return;
            const dx = e.clientX - sx, dy = e.clientY - sy;
            if (!live) {
                if (Math.hypot(dx, dy) < (touch ? 8 : 6))
                    return;
                if (touch && performance.now() - time < 160)
                    return cancel();
                if (el.isConnected && e.buttons)
                    el.setPointerCapture(pointer);
                activate();
            }
            x = dx;
            y = dy;
            latest.current.onDragMove?.(event());
        }, capture);
        window.addEventListener("pointerup", (e) => {
            if (e.pointerId !== pointer)
                return;
            x = e.clientX - sx;
            y = e.clientY - sy;
            finish(false);
        }, capture);
        window.addEventListener("pointercancel", (e) => {
            if (e.pointerId === pointer)
                cancel();
        }, capture);
        el.addEventListener("lostpointercapture", (e) => {
            if (e.target === el && e.pointerId === pointer)
                cancel();
        }, { signal });
        if (touch)
            document.addEventListener("touchmove", (e) => {
                if (live || performance.now() - time >= 160) {
                    if (e.cancelable)
                        e.preventDefault();
                    else
                        cancel();
                }
            }, { signal, passive: false });
    }
    function onPointerDown(e) {
        if (e.defaultPrevented || !e.isPrimary || e.button !== 0)
            return;
        const control = e.target.closest(controls);
        if (control &&
            control !== e.currentTarget &&
            e.currentTarget.contains(control))
            return;
        begin(e.currentTarget, e);
    }
    function onKeyDown(e) {
        if (e.defaultPrevented ||
            e.repeat ||
            e.target !== e.currentTarget ||
            ![" ", "Enter"].includes(e.key))
            return;
        e.preventDefault();
        begin(e.currentTarget);
    }
    return {
        listeners: {
            onPointerDown,
            onKeyDown,
            onDragStart: (e) => e.preventDefault(),
        },
        attributes: {
            tabIndex: 0,
            role: "button",
            "aria-pressed": isDragging,
            "aria-roledescription": "draggable",
        },
        isDragging,
    };
}
