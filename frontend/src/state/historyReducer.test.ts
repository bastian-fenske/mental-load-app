import {describe, expect, it} from "vitest";
import {createSampleProject} from "../storage/sample";
import {createHistory, HISTORY_LIMIT, historyReducer} from "./historyReducer";
import type {History} from "./historyReducer";

const start = (): History => createHistory(createSampleProject());
const addMember = (history: History, name: string): History =>
  historyReducer(history, { type: "addMember", id: name, name });

describe("history", () => {
  it("undoes and redoes a change", () => {
    const before = start();
    const changed = addMember(before, "Kim");
    const undone = historyReducer(changed, { type: "undo" });
    expect(undone.present).toBe(before.present);
    expect(historyReducer(undone, { type: "redo" }).present).toBe(changed.present);
  });

  it("forgets the undone states after a new change", () => {
    const undone = historyReducer(addMember(start(), "Kim"), { type: "undo" });
    expect(addMember(undone, "Alex").future).toEqual([]);
  });

  it("records no step when nothing changes", () => {
    const history = start();
    const member = history.present.members[0]!;
    expect(historyReducer(history, { type: "renameMember", id: member.id, name: member.name })).toBe(history);
  });

  it("can undo replacing the project, but not loading it", () => {
    const history = start();
    const replaced = historyReducer(history, { type: "replaceProject", project: { members: [], children: [] } });
    expect(historyReducer(replaced, { type: "undo" }).present).toBe(history.present);
    const loaded = historyReducer(replaced, { type: "load", project: history.present });
    expect(loaded.past).toEqual([]);
  });

  it("keeps a limited number of steps", () => {
    let history = start();
    for (let i = 0; i <= HISTORY_LIMIT; i++) history = addMember(history, `member ${i}`);
    expect(history.past).toHaveLength(HISTORY_LIMIT);
  });
});
