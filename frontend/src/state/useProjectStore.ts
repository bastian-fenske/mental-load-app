import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { Dispatch } from "react";
import { createSampleProject } from "../storage/sample";
import { ProjectFormatError } from "../storage/projectSchema";
import { loadProject, saveProject } from "../storage/projectApi";
import { projectReducer } from "./projectReducer";
import type { Action } from "./projectReducer";
import {Project} from "../domain/project";

const SAVE_DELAY_MS = 600;

export type Phase =
  | { kind: "loading" }
  /** Stored data exists but does not match the format. Nothing is overwritten until the user decides. */
  | { kind: "invalid"; message: string }
  /** `offline`: the server was not reachable, changes are not saved. */
  | { kind: "ready"; offline: boolean };

export type SaveState = "saved" | "saving" | "error";

export interface ProjectStore {
  phase: Phase;
  project: Project;
  dispatch: Dispatch<Action>;
  saveState: SaveState;
  /** Leaves the "invalid" phase with the sample data. The next change overwrites the stored data (the server keeps backups). */
  startWithSample: () => void;
}

/** The project state, loaded from the server at start and saved there after every change. */
export function useProjectStore(): ProjectStore {
  const [project, dispatch] = useReducer(projectReducer, undefined, createSampleProject);
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [saveState, setSaveState] = useState<SaveState>("saved");
  // The last project known to be on the server. Only a different project is saved.
  const baseline = useRef<Project>(project);

  useLoadOnStart(dispatch, setPhase, baseline);
  useAutosave(project, phase, baseline, setSaveState);

  const startWithSample = useCallback(() => {
    setPhase({ kind: "ready", offline: false });
  }, []);

  return { phase, project, dispatch, saveState, startWithSample };
}

function useLoadOnStart(dispatch: Dispatch<Action>, setPhase: (phase: Phase) => void, baseline: { current: Project }): void {
  useEffect(() => {
    let cancelled = false;
    loadProject().then(
      stored => {
        if (cancelled) return;
        if (stored) {
          baseline.current = stored;
          dispatch({ type: "replaceProject", project: stored });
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
  }, [dispatch, setPhase, baseline]);
}

function useAutosave(project: Project, phase: Phase, baseline: { current: Project }, setSaveState: (state: SaveState) => void): void {
  useEffect(() => {
    if (phase.kind !== "ready" || phase.offline || project === baseline.current) return undefined;
    setSaveState("saving");
    const timer = setTimeout(() => {
      saveProject(project).then(
        () => {
          baseline.current = project;
          setSaveState("saved");
        },
        () => setSaveState("error"),
      );
    }, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [project, phase, baseline, setSaveState]);
}
