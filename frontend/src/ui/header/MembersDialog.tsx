import { useState } from "react";
import type { Dispatch } from "react";
import { memberColor } from "../../domain/labels";
import type { Action } from "../../state/projectReducer";
import { AddInput, NameInput } from "../shared/controls";
import { useEscape } from "../shared/useEscape";
import { ConfirmDialog } from "../shared/MessageDialog";
import {Project} from "../../domain/project";
import {Member} from "../../domain/member";

export function MembersDialog({ project, dispatch, onClose }: { project: Project; dispatch: Dispatch<Action>; onClose: () => void }) {
  useEscape(onClose);

  const [leaving, setLeaving] = useState<Member | null>(null);

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="dialog" role="dialog" aria-label="Personen" onClick={e => e.stopPropagation()}>
        <header>
          <h2>Personen</h2>
          <button className="btn" onClick={onClose}>Schließen</button>
        </header>
        <section>
          {project.members.map(m => (
            <div key={m.id} className="member-row">
              <span className="dot" style={{ background: memberColor(project, m.id) }} />
              <NameInput value={m.name} onCommit={name => dispatch({ type: "renameMember", id: m.id, name })} />
              <button className="btn danger-text" onClick={() => setLeaving(m)}>Entfernen</button>
            </div>
          ))}
        </section>
        <section>
          <AddInput placeholder="+ Person hinzufügen" label="Neue Person" onAdd={name => dispatch({ type: "addMember", id: crypto.randomUUID(), name })} />
        </section>
      </div>
      {leaving && (
        <ConfirmDialog title="Person entfernen" confirmLabel="Entfernen"
          message={`„${leaving.name}“ entfernen? Die Person wird aus allen Zuständigkeiten gestrichen.`}
          onConfirm={() => dispatch({ type: "removeMember", id: leaving.id })} onClose={() => setLeaving(null)} />
      )}
    </div>
  );
}
