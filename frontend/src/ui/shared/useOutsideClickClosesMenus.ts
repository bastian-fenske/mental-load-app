import { useEffect } from "react";

/** Closes every open <details> menu as soon as the pointer goes down outside of it. */
export function useOutsideClickClosesMenus(): void {
  useEffect(() => {
    // Capture phase: elements that stop the event from bubbling must not keep a menu open.
    document.addEventListener("pointerdown", closeMenusNotContainingTarget, true);
    return () => document.removeEventListener("pointerdown", closeMenusNotContainingTarget, true);
  }, []);
}

function closeMenusNotContainingTarget(event: PointerEvent): void {
  document.querySelectorAll("details.menu[open]").forEach(menu => {
    if (!menu.contains(event.target as Node)) menu.removeAttribute("open");
  });
}
