import { useState } from "react";
import type { FormEvent, KeyboardEvent, MouseEvent } from "react";

/** Small reusable building blocks. */

export function NameInput({ value, onCommit }: { value: string; onCommit: (name: string) => void }) {
  const commit = (input: HTMLInputElement): void => {
    const next = input.value.trim();
    if (next && next !== value) onCommit(next);
    else input.value = value;
  };
  return (
    <input key={value} className="name-input" defaultValue={value} aria-label="Name"
      onBlur={e => commit(e.currentTarget)} onKeyDown={commitOnEnterRevertOnEscape(value)} />
  );
}

/** A single line input that adds an item on Enter. */
export function AddInput({ placeholder, label, onAdd, onCancel, autoFocus }: {
  placeholder: string;
  label: string;
  onAdd: (text: string) => void;
  onCancel?: () => void;
  autoFocus?: boolean;
}) {
  const [text, setText] = useState("");
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setText("");
  };
  return (
    <form className="add" onSubmit={submit}>
      <input value={text} autoFocus={autoFocus} onChange={e => setText(e.target.value)} placeholder={placeholder} aria-label={label}
        onBlur={() => { if (onCancel && !text.trim()) onCancel(); }}
        onKeyDown={e => { if (e.key === "Escape" && onCancel) onCancel(); }} />
    </form>
  );
}

/** Closes the <details> menu that contains the clicked element. */
export function closeMenu(e: MouseEvent<HTMLElement> | { currentTarget: HTMLElement }): void {
  e.currentTarget.closest("details")?.removeAttribute("open");
}

/**
 * Places the panel of an opened <details> menu relative to the viewport (use with the "floating" class),
 * so it is not clipped by a scrolling ancestor. Opens upwards when there is no room below.
 * The menu closes on the next scroll, because a fixed panel would not follow its row.
 */
export function placeFloatingMenu(details: HTMLDetailsElement): void {
  if (!details.open) return;
  const summary = details.querySelector("summary");
  const panel = details.querySelector<HTMLElement>(".menu-panel");
  if (!summary || !panel) return;
  const gap = 4;
  const anchor = summary.getBoundingClientRect();
  const size = panel.getBoundingClientRect();
  const fitsBelow = anchor.bottom + gap + size.height <= window.innerHeight;
  const top = fitsBelow ? anchor.bottom + gap : Math.max(gap, anchor.top - gap - size.height);
  const left = Math.max(gap, Math.min(anchor.right - size.width, window.innerWidth - size.width - gap));
  panel.style.top = `${top}px`;
  panel.style.left = `${left}px`;
  window.addEventListener("scroll", () => details.removeAttribute("open"), { capture: true, once: true });
}

function commitOnEnterRevertOnEscape(original: string | number) {
  return (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter") e.currentTarget.blur();
    if (e.key === "Escape") {
      e.currentTarget.value = String(original);
      e.currentTarget.blur();
    }
  };
}
