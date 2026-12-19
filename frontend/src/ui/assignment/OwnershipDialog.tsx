import { useState } from "react";
import type { Dispatch } from "react";
import { formatCount, memberColor } from "../../domain/labels";
import { nodesOnPath } from "../../domain/tree";
import type { Action } from "../../state/projectReducer";
import { useEscape } from "../shared/useEscape";
import {namesOf, Project} from "../../domain/project";
import {Area} from "../../domain/area";
import {ownersOf} from "../../domain/ownership";

/** Who holds an area, and the handover to somebody else. */
export function OwnershipDialog({ project, area, dispatch, onClose }: {
  project: Project;
  area: Area;
  dispatch: Dispatch<Action>;
  onClose: () => void;
}) {
  const [handoverSelection, setHandoverSelection] = useState<string[]>([]);
  useEscape(onClose);

  const owners = ownersOf(area);
  const handover = area.ownership?.handoverTo;
  const pathLabel = (nodesOnPath(project.children, area.id) ?? []).slice(0, -1).map(n => n.name).join(" › ");

  const toggleOwner = (id: string): void => {
    const ids = owners.includes(id) ? owners.filter(x => x !== id) : [...owners, id];
    dispatch({ type: "setOwners", id: area.id, memberIds: ids });
  };
  const toggleHandoverTarget = (id: string): void =>
    setHandoverSelection(sel => (sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]));
  const startHandover = (): void => {
    dispatch({ type: "startHandover", id: area.id, toIds: handoverSelection });
    setHandoverSelection([]);
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="dialog" role="dialog" aria-label={area.name} onClick={e => e.stopPropagation()}>
        <header>
          <div>
            <h2>{area.name}</h2>
            <p className="muted small">{pathLabel && `${pathLabel} · `}Gewicht {formatCount(area.weight)}</p>
          </div>
          <button className="btn" onClick={onClose}>Schließen</button>
        </header>

        {area.outcome && <p className="readonly">{area.outcome}</p>}

        <hr/>

        <section>
          <h4>Zuständig</h4>
          <div className="chips">
            {project.members.map(m => (
              <button key={m.id} className={owners.includes(m.id) ? "chip on" : "chip"} disabled={!!handover} onClick={() => toggleOwner(m.id)}>
                <span className="dot" style={{ background: memberColor(project, m.id) }} />{m.name}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h4>Übergabe</h4>
          {handover ? (
            <>
              <p>Übergabe von {namesOf(project, owners) || "niemandem"} an <strong>{namesOf(project, handover)}</strong> läuft.</p>
              <div className="row">
                <button className="btn primary" onClick={() => dispatch({ type: "completeHandover", id: area.id })}>Übergabe abschließen</button>
                <button className="btn" onClick={() => dispatch({ type: "cancelHandover", id: area.id })}>Übergabe abbrechen</button>
              </div>
            </>
          ) : (
            <>
              <div className="chips">
                {project.members.map(m => (
                  <button key={m.id} className={handoverSelection.includes(m.id) ? "chip on" : "chip"} onClick={() => toggleHandoverTarget(m.id)}>
                    {m.name}
                  </button>
                ))}
              </div>
              <div className="row">
                <button className="btn" disabled={handoverSelection.length === 0} onClick={startHandover}>
                  Übergabe starten{handoverSelection.length ? ` an ${namesOf(project, handoverSelection)}` : ""}
                </button>
              </div>
            </>
          )}
        </section>

        {area.notes && (
          <section>
            <h4>Notizen</h4>
            <p className="readonly muted">{area.notes}</p>
          </section>
        )}
      </div>
    </div>
  );
}
