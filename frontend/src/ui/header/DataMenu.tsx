import { useRef, useState } from "react";
import type { ChangeEvent, Dispatch } from "react";
import { createSampleProject } from "../../storage/sample";
import type { Action } from "../../state/projectReducer";
import { downloadProject, readProjectFile } from "../../storage/projectFiles";
import { closeMenu } from "../shared/controls";
import { ConfirmDialog, NoticeDialog } from "../shared/MessageDialog";
import {Project} from "../../domain/project";

export function DataMenu({ project, dispatch }: { project: Project; dispatch: Dispatch<Action> }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmingSample, setConfirmingSample] = useState(false);

  const importFile = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      dispatch({ type: "replaceProject", project: await readProjectFile(file) });
    } catch (error) {
      setImportError(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <>
      <details className="menu">
        <summary className="btn">Daten</summary>
        <div className="menu-panel">
          <button onClick={e => { closeMenu(e); downloadProject(project); }}>Als JSON speichern</button>
          <button onClick={e => { closeMenu(e); fileInput.current?.click(); }}>JSON laden …</button>
          <button onClick={e => { closeMenu(e); setConfirmingSample(true); }}>Beispieldaten laden</button>
        </div>
      </details>
      <input ref={fileInput} type="file" accept="application/json" hidden onChange={e => void importFile(e)} />
      {confirmingSample && (
        <ConfirmDialog title="Beispieldaten laden" message="Alle Änderungen verwerfen und die Beispieldaten laden?" confirmLabel="Laden"
          onConfirm={() => dispatch({ type: "replaceProject", project: createSampleProject() })} onClose={() => setConfirmingSample(false)} />
      )}
      {importError !== null && <NoticeDialog title="Import fehlgeschlagen" message={importError} onClose={() => setImportError(null)} />}
    </>
  );
}
