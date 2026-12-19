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

function commitOnEnterRevertOnEscape(original: string | number) {
  return (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter") e.currentTarget.blur();
    if (e.key === "Escape") {
      e.currentTarget.value = String(original);
      e.currentTarget.blur();
    }
  };
}
