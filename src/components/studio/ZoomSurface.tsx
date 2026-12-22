"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

type Point = { x: number; y: number };
const origin = { x: 0, y: 0 };

function center(points: Point[]) {
  const [a, b = a] = points;
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    span: Math.hypot(a.x - b.x, a.y - b.y),
  };
}

// Keep the clipping region, labels and controls fixed while transforming the media.
export default function ZoomSurface({
  children,
  zoom,
  onZoom,
  className,
}: {
  children: ReactNode;
  zoom: number;
  onZoom: (value: number) => void;
  className: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const offset = useRef(origin);
  const pointers = useRef(new Map<number, Point>());
  const scale = useRef(zoom);
  const change = useRef(onZoom);

  const sync = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    change.current = onZoom;
    scale.current = zoom;
    sync.current();
  }, [zoom, onZoom]);
  useLayoutEffect(() => {
    const element = root.current!;
    function position(next: Point) {
      const limit = Math.max(0, scale.current - 1) / 2;
      const clamp = (value: number, bound: number) =>
        Math.max(-bound, Math.min(bound, value));
      offset.current = {
        x: clamp(next.x, element.clientWidth * limit),
        y: clamp(next.y, element.clientHeight * limit),
      };
      element.style.setProperty(
        "--media-transform",
        "translate(" +
          offset.current.x +
          "px," +
          offset.current.y +
          "px) scale(" +
          scale.current +
          ")",
      );
    }
    sync.current = () => position(offset.current);
    sync.current();
    const resize = new ResizeObserver(() => position(offset.current));
    resize.observe(element);
    function focusAt(before: Point, after: Point, factor: number) {
      const rect = element.getBoundingClientRect();
      const next = Math.min(4, Math.max(0.75, scale.current * factor));
      const ratio = next / scale.current;
      const move = (old: number, start: number, end: number, middle: number) =>
        end - middle - (start - middle - old) * ratio;
      const x = move(
        offset.current.x,
        before.x,
        after.x,
        rect.left + rect.width / 2,
      );
      const y = move(
        offset.current.y,
        before.y,
        after.y,
        rect.top + rect.height / 2,
      );
      if (next !== scale.current) {
        scale.current = next;
        change.current(next);
      }
      position({ x, y });
    }
    function wheel(e: WheelEvent) {
      if ((e.target as Element).closest("button") || !e.deltaY) return;
      e.preventDefault();
      const anchor = { x: e.clientX, y: e.clientY };
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      focusAt(
        anchor,
        anchor,
        Math.exp(
          -Math.sign(delta) *
            Math.min(0.24, Math.abs(delta) * (e.ctrlKey ? 0.01 : 0.002)),
        ),
      );
    }
    const points = pointers.current;
    function down(e: PointerEvent) {
      if (
        e.button !== 0 ||
        points.size >= 2 ||
        (e.target as Element).closest("button")
      )
        return;
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (points.size === 1 && e.target instanceof HTMLInputElement) return;
      for (const id of points.keys()) element.setPointerCapture(id);
      element.dataset.dragging = "true";
    }
    function move(e: PointerEvent) {
      if (!points.has(e.pointerId)) return;
      const before = center([...points.values()]);
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!element.hasPointerCapture(e.pointerId)) return;
      const after = center([...points.values()]);
      focusAt(
        before,
        after,
        before.span && after.span ? after.span / before.span : 1,
      );
    }
    function end(e: PointerEvent) {
      points.delete(e.pointerId);
      if (!points.size) delete element.dataset.dragging;
    }
    function reset(e: MouseEvent) {
      if ((e.target as Element).closest("button")) return;
      scale.current = 1;
      position(origin);
      change.current(1);
    }
    const events = new AbortController();
    const options = { signal: events.signal };
    element.addEventListener("wheel", wheel, { ...options, passive: false });
    element.addEventListener("dblclick", reset, options);
    element.addEventListener("pointerdown", down, options);
    element.addEventListener("pointermove", move, options);
    window.addEventListener("pointerup", end, options);
    window.addEventListener("pointercancel", end, options);
    return () => {
      events.abort();
      resize.disconnect();
    };
  }, []);
  return (
    <div
      ref={root}
      className={"zoom-surface " + className}
      data-zoomed={zoom > 1}
    >
      {children}
    </div>
  );
}
