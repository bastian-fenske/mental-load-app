import { useEffect, useRef } from "react";

/** Handlers of all open dialogs, the topmost one last. */
const handlers: { current: () => void }[] = [];

/** Calls handler when Escape is pressed. With several dialogs open, only the one opened last reacts. */
export function useEscape(handler: () => void): void {
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    handlers.push(latest);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      handlers.splice(handlers.indexOf(latest), 1);
      if (handlers.length === 0) window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key === "Escape") handlers[handlers.length - 1]?.current();
}
