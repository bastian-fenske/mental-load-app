import {Project} from "../domain/project";
import {projectReducer} from "./projectReducer";
import type {Action} from "./projectReducer";

export const HISTORY_LIMIT = 100;

export interface History {
  /** Earlier states, the most recent one last. */
  past: Project[];
  present: Project;
  /** Undone states, the next one to redo first. */
  future: Project[];
}

export type HistoryAction =
  | Action
  | { type: "undo" }
  | { type: "redo" }
  /** Replaces the project and forgets the history, e.g. after loading from the server. */
  | { type: "load"; project: Project };

export function historyReducer(history: History, action: HistoryAction): History {
  switch (action.type) {
    case "load":
      return createHistory(action.project);
    case "undo":
      return undo(history);
    case "redo":
      return redo(history);
    default:
      return record(history, projectReducer(history.present, action));
  }
}

export function createHistory(project: Project): History {
  return { past: [], present: project, future: [] };
}

/** Adds a new state as an undo step. A state with the same content is not a step. */
function record(history: History, next: Project): History {
  if (JSON.stringify(next) === JSON.stringify(history.present)) return history;
  return { past: [...history.past, history.present].slice(-HISTORY_LIMIT), present: next, future: [] };
}

function undo(history: History): History {
  const previous = history.past[history.past.length - 1];
  if (!previous) return history;
  return { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future] };
}

function redo(history: History): History {
  const [next, ...future] = history.future;
  if (!next) return history;
  return { past: [...history.past, history.present], present: next, future };
}
