import {Area} from "../../domain/area";
import {memberName, Project} from "../../domain/project";
import {useEscape} from "../shared/useEscape";

export type MoveMode = "handover" | "direct";

/** Asks whether an area dragged to another person is handed over step by step or assigned right away. */
export function MoveChoiceDialog({ project, area, fromKey, toKey, onChoose, onCancel }: {
  project: Project;
  area: Area;
  fromKey: string;
  toKey: string;
  onChoose: (mode: MoveMode) => void;
  onCancel: () => void;
}) {
  useEscape(onCancel);

  return (
    <div className="backdrop" onClick={onCancel}>
      <div className="dialog" role="dialog" aria-label={area.name} onClick={e => e.stopPropagation()}>
        <header>
          <div>
            <h2>{area.name}</h2>
            <p className="muted small">{describeMove(project, fromKey, toKey)}</p>
          </div>
        </header>
        <p>Als Übergabe starten oder direkt zuweisen?</p>
        <div className="row">
          <button className="btn primary" onClick={() => onChoose("handover")}>Übergabe starten</button>
          <button className="btn" onClick={() => onChoose("direct")}>Direkt zuweisen</button>
          <button className="btn" onClick={onCancel}>Abbrechen</button>
        </div>
      </div>
    </div>
  );
}

function describeMove(project: Project, fromKey: string, toKey: string): string {
  const from = fromKey === "none" ? "niemandem" : memberName(project, fromKey);
  return `Von ${from} an ${memberName(project, toKey)}`;
}
