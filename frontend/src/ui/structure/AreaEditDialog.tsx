import { useState } from "react";
import type { Dispatch, FormEvent } from "react";
import { nodesOnPath } from "../../domain/tree";
import type { Action } from "../../state/projectReducer";
import { useEscape } from "../shared/useEscape";
import { ConfirmDialog } from "../shared/MessageDialog";
import {Project} from "../../domain/project";
import {Area} from "../../domain/area";

/** Edit name, weight, outcome and notes of an area. */
export function AreaEditDialog({ project, area, dispatch, onClose }: {
  project: Project;
  area: Area;
  dispatch: Dispatch<Action>;
  onClose: () => void;
}) {
  const [name, setName] = useState(area.name);
  const [weight, setWeight] = useState(String(area.weight));
  const [outcome, setOutcome] = useState(area.outcome);
  const [notes, setNotes] = useState(area.notes);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  useEscape(onClose);

  const parsedWeight = Number.parseFloat(weight.replace(",", "."));
  const valid = name.trim().length > 0 && Number.isFinite(parsedWeight) && parsedWeight >= 0;
  const pathLabel = (nodesOnPath(project.children, area.id) ?? []).slice(0, -1).map(n => n.name).join(" › ");

  const save = (e: FormEvent): void => {
    e.preventDefault();
    if (!valid) return;
    dispatch({ type: "updateArea", id: area.id, patch: { name: name.trim(), weight: parsedWeight, outcome: outcome.trim(), notes } });
    onClose();
  };
  const remove = (): void => {
    dispatch({ type: "deleteNode", id: area.id });
    onClose();
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <form className="dialog" role="dialog" aria-label="Bereich bearbeiten" onClick={e => e.stopPropagation()} onSubmit={save}>
        <header>
          <div>
            <h2>Bereich bearbeiten</h2>
            {pathLabel && <p className="muted small">{pathLabel}</p>}
          </div>
        </header>
        <section>
          <label className="field">
            Name
            <input type="text" autoFocus value={name} onChange={e => setName(e.target.value)} />
          </label>
          <label className="field">
            Gewicht
            <input type="number" min="0" step="1" value={weight} onChange={e => setWeight(e.target.value)} />
          </label>
          <label className="field">
            Zustand, der gehalten wird (ein Satz)
            <textarea rows={3} value={outcome} onChange={e => setOutcome(e.target.value)}
              placeholder="z. B.: Die Kinder haben immer ausreichend Kleidung, winters wie sommers." />
          </label>
          <label className="field">
            Notizen
            <textarea rows={6} value={notes} onChange={e => setNotes(e.target.value)} />
          </label>
        </section>
        <div className="row">
          <button type="submit" className="btn primary" disabled={!valid}>Speichern</button>
          <button type="button" className="btn" onClick={onClose}>Abbrechen</button>
          <button type="button" className="btn danger-text push-right" onClick={() => setConfirmingDelete(true)}>Löschen</button>
        </div>
      </form>
      {confirmingDelete && (
        <ConfirmDialog title="Bereich löschen" message={`„${area.name}“ löschen?`} confirmLabel="Löschen"
          onConfirm={remove} onClose={() => setConfirmingDelete(false)} />
      )}
    </div>
  );
}
