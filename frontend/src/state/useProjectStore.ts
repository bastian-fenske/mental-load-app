import { useCallback, useEffect, useReducer, useState } from "react";
import type { Dispatch } from "react";
import { createSampleProject } from "../storage/sample";
import { ProjectFormatError } from "../storage/projectSchema";
import { loadProject, saveProject } from "../storage/projectApi";
import { createAutosaver } from "../storage/autosaver";
import type { Autosaver, SaveState } from "../storage/autosaver";
import { createHistory, historyReducer } from "./historyReducer";
import type { HistoryAction } from "./historyReducer";
import type { Action } from "./projectReducer";
import {Project} from "../domain/project";

const SAVE_DELAY_MS = 600;

export type { SaveState };

export type Phase =
  | { kind: "loading" }
  /** Stored data exists but does not match the format. Nothing is overwritten until the user decides. */
  | { kind: "invalid"; message: string }
  /** `offline`: the server was not reachable, changes are not saved. */
  | { kind: "ready"; offline: boolean };

export interface ProjectStore {
  phase: Phase;
  project: Project;
  dispatch: Dispatch<Action>;
  saveState: SaveState;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  /** Leaves the "invalid" phase with the sample data. The next change overwrites the stored data (the server keeps backups). */
  startWithSample: () => void;
}

/** The project state, loaded from the server at start and saved there after every change. */
export function useProjectStore(): ProjectStore {
  const [history, dispatch] = useReducer(historyReducer, undefined, () => createHistory(createSampleProject()));
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const project = history.present;
  // The initial project counts as stored: only a different one is saved.
  const [autosaver] = useState(() => createAutosaver(project, saveProject, setSaveState, SAVE_DELAY_MS));

  useLoadOnStart(dispatch, setPhase, autosaver);
  useAutosave(project, phase, autosaver);

  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);
  const startWithSample = useCallback(() => {
    setPhase({ kind: "ready", offline: false });
  }, []);

  return {
    phase,
    project,
    dispatch,
    saveState,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undo,
    redo,
    startWithSample,
  };
}

function useLoadOnStart(dispatch: Dispatch<HistoryAction>, setPhase: (phase: Phase) => void, autosaver: Autosaver<Project>): void {
  useEffect(() => {
    let cancelled = false;
    loadProject().then(
      stored => {
        if (cancelled) return;
        if (stored) {
          autosaver.markStored(stored);
          dispatch({ type: "load", project: stored });
        }
        setPhase({ kind: "ready", offline: false });
      },
      (error: unknown) => {
        if (cancelled) return;
        if (error instanceof ProjectFormatError) setPhase({ kind: "invalid", message: error.message });
        else setPhase({ kind: "ready", offline: true });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [dispatch, setPhase, autosaver]);
}

function useAutosave(project: Project, phase: Phase, autosaver: Autosaver<Project>): void {
  useEffect(() => {
    if (phase.kind === "ready" && !phase.offline) autosaver.update(project);
  }, [project, phase, autosaver]);
}
