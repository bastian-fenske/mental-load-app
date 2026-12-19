import { useRef } from "react";
import type { ChangeEvent, Dispatch } from "react";
import { createSampleProject } from "../../storage/sample";
import type { Action } from "../../state/projectReducer";
import { downloadProject, readProjectFile } from "../../storage/projectFiles";
import { closeMenu } from "../shared/controls";
import {Project} from "../../domain/project";

export function DataMenu({ project, dispatch }: { project: Project; dispatch: Dispatch<Action> }) {
  const fileInput = useRef<HTMLInputElement>(null);

  const importFile = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      dispatch({ type: "replaceProject", project: await readProjectFile(file) });
    } catch (error) {
      window.alert(`Import fehlgeschlagen: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  return (
    <>
      <details className="menu">
        <summary className="btn">Daten</summary>
        <div className="menu-panel">
          <button onClick={e => { closeMenu(e); downloadProject(project); }}>Als JSON speichern</button>
          <button onClick={e => { closeMenu(e); fileInput.current?.click(); }}>JSON laden …</button>
          <button onClick={e => {
            closeMenu(e);
            if (window.confirm("Alle Änderungen verwerfen und die Beispieldaten laden?")) {
              dispatch({ type: "replaceProject", project: createSampleProject() });
            }
          }}>Beispieldaten laden</button>
        </div>
      </details>
      <input ref={fileInput} type="file" accept="application/json" hidden onChange={e => void importFile(e)} />
    </>
  );
}
