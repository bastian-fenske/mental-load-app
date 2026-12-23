export type SaveState = "saved" | "saving" | "error";

export interface Autosaver<T> {
  /** Tells the autosaver that this value is what the storage holds. */
  markStored(value: T): void;
  /** Saves the value after a delay, unless it is the stored one. */
  update(value: T): void;
}

/**
 * Saves the latest value, one save at a time. A change made while a save is running is saved afterwards,
 * even if it returns to the previously stored value (undo).
 */
export function createAutosaver<T>(
  initial: T,
  save: (value: T) => Promise<void>,
  onState: (state: SaveState) => void,
  delayMs: number,
): Autosaver<T> {
  // null: unknown what the storage holds.
  let stored: T | null = initial;
  let latest = initial;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let saving = false;

  const schedule = (): void => {
    clearTimeout(timer);
    if (saving) return;
    if (latest === stored) {
      onState("saved");
      return;
    }
    onState("saving");
    timer = setTimeout(() => void flush(), delayMs);
  };

  const flush = async (): Promise<void> => {
    const value = latest;
    saving = true;
    try {
      await save(value);
      stored = value;
      saving = false;
      schedule();
    } catch {
      stored = null;
      saving = false;
      // Retry only with a newer value; otherwise wait for the next change.
      if (latest === value) onState("error");
      else schedule();
    }
  };

  return {
    markStored(value) {
      stored = value;
      latest = value;
    },
    update(value) {
      latest = value;
      schedule();
    },
  };
}
