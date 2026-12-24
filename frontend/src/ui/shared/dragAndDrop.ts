import { useEffect, useRef, useState } from "react";
import type { DragEvent } from "react";

/**
 * Native HTML5 drag and drop helpers.
 *
 * dataTransfer cannot be read during dragover, so the payload of the running drag is also kept
 * in a module variable and targets decide from it what they accept.
 */

export const HOVER_ACTIVATE_DELAY_MS = 700;

export type DragPayload =
  | { kind: "category"; id: string; fromParentId: string | null }
  | { kind: "area"; id: string; fromParentId: string | null }
  | { kind: "assign"; id: string; fromKey: string };

export type DragKind = DragPayload["kind"];

let activeDrag: DragPayload | null = null;

export function currentDrag(): DragPayload | null {
  return activeDrag;
}

export function startDrag(e: DragEvent, data: DragPayload): void {
  activeDrag = data;
  e.dataTransfer.setData("text/plain", JSON.stringify(data));
  e.dataTransfer.effectAllowed = "move";
}

/** The payload of the drag that ends on a target. Only valid in drop handlers. */
export function readDrag(e: DragEvent): DragPayload | null {
  try {
    return JSON.parse(e.dataTransfer.getData("text/plain")) as DragPayload;
  } catch {
    return null;
  }
}

/**
 * A drop target for one or several kinds of drag, optionally narrowed by accepts.
 * Returns whether a matching drag is over it, and the handlers.
 */
export function useDropTarget<K extends DragKind>(
  kinds: K | readonly K[],
  onDropData: (data: Extract<DragPayload, { kind: K }>) => void,
  accepts: (data: DragPayload) => boolean = () => true,
) {
  const [isOver, setIsOver] = useState(false);
  useResetOnDragEnd(isOver, () => setIsOver(false));

  const matches = (data: DragPayload | null): data is Extract<DragPayload, { kind: K }> =>
    !!data && ([kinds].flat() as DragKind[]).includes(data.kind) && accepts(data);

  const props = {
    onDragOver: (e: DragEvent) => {
      if (!matches(activeDrag)) return;
      e.preventDefault();
      setIsOver(true);
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsOver(false);
    },
    onDrop: (e: DragEvent) => {
      const data = readDrag(e);
      setIsOver(false);
      if (!matches(data)) return;
      e.preventDefault();
      e.stopPropagation();
      onDropData(data);
    },
  };
  return [isOver, props] as const;
}

/**
 * Runs onActivate when an accepted drag has rested on the element for the delay.
 * Returns whether the countdown is running, and handlers to call from the element's own handlers.
 */
export function useHoverActivate(accepts: (drag: DragPayload | null) => boolean, onActivate: () => void, delay = HOVER_ACTIVATE_DELAY_MS) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(onActivate);
  latest.current = onActivate;

  const cancel = (): void => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    setArmed(false);
  };
  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);
  useResetOnDragEnd(armed, cancel);

  // Started on dragenter as well as dragover: dragover is not guaranteed to repeat while the pointer rests.
  const start = (): void => {
    if (!accepts(activeDrag) || timer.current !== null) return;
    setArmed(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setArmed(false);
      latest.current();
    }, delay);
  };
  const props = {
    onDragEnter: start,
    onDragOver: start,
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) cancel();
    },
    onDrop: cancel,
  };
  return [armed, props] as const;
}

/**
 * Clears a hover highlight when the drag ends anywhere. A drop handled by a child
 * (which stops propagation) or a drop outside every target never reaches the parent otherwise.
 */
export function useResetOnDragEnd(active: boolean, reset: () => void): void {
  const latest = useRef(reset);
  latest.current = reset;
  useEffect(() => {
    if (!active) return undefined;
    const run = (): void => latest.current();
    window.addEventListener("dragend", run);
    window.addEventListener("drop", run, true);
    return () => {
      window.removeEventListener("dragend", run);
      window.removeEventListener("drop", run, true);
    };
  }, [active]);
}

/** Forgets the running drag when it ends. After a drop this happens once the handlers have run. */
export function useClearDragOnEnd(): void {
  useEffect(() => {
    const clear = (): void => {
      activeDrag = null;
    };
    const clearAfterDrop = (): void => {
      setTimeout(clear, 0);
    };
    window.addEventListener("dragend", clear);
    window.addEventListener("drop", clearAfterDrop, true);
    return () => {
      window.removeEventListener("dragend", clear);
      window.removeEventListener("drop", clearAfterDrop, true);
    };
  }, []);
}
