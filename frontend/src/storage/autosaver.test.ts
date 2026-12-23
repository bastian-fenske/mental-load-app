import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {createAutosaver} from "./autosaver";
import type {SaveState} from "./autosaver";

const DELAY = 10;

/** An autosaver whose saves finish only when the test says so. */
function setup() {
  const saves: Array<{ value: string; succeed: () => void; fail: () => void }> = [];
  const states: SaveState[] = [];
  const save = (value: string): Promise<void> =>
    new Promise((resolve, reject) => saves.push({ value, succeed: resolve, fail: () => reject(new Error("offline")) }));
  const autosaver = createAutosaver<string>("a", save, state => states.push(state), DELAY);
  const wait = () => vi.advanceTimersByTimeAsync(DELAY);
  return { autosaver, saves, wait, state: () => states[states.length - 1] };
}

describe("autosaver", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("saves nothing when a change is undone before the save starts", async () => {
    const { autosaver, saves, wait, state } = setup();
    autosaver.update("b");
    autosaver.update("a");
    await wait();
    expect(saves).toEqual([]);
    expect(state()).toBe("saved");
  });

  it("saves the undone value after a running save", async () => {
    const { autosaver, saves, wait, state } = setup();
    autosaver.update("b");
    await wait();
    autosaver.update("a");
    await wait();
    expect(saves).toHaveLength(1);
    saves[0]!.succeed();
    await wait();
    expect(saves[1]!.value).toBe("a");
    saves[1]!.succeed();
    await wait();
    expect(state()).toBe("saved");
  });

  it("reports a failed save and saves again after an undo", async () => {
    const { autosaver, saves, wait, state } = setup();
    autosaver.update("b");
    await wait();
    saves[0]!.fail();
    await wait();
    expect(state()).toBe("error");
    expect(saves).toHaveLength(1);
    autosaver.update("a");
    await wait();
    expect(saves[1]!.value).toBe("a");
  });
});
