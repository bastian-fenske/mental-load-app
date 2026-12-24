import { formatCount, memberColor } from "../../domain/labels";
import { handoversOf } from "../../domain/ownership";
import type { Handover } from "../../domain/ownership";
import { namesOf } from "../../domain/project";
import type { Project } from "../../domain/project";

/** All handovers in progress. Opening one shows the ownership dialog, where it can be completed or cancelled. */
export function HandoversView({ project, onOpenArea }: { project: Project; onOpenArea: (areaId: string) => void }) {
  const handovers = handoversOf(project.children);

  return (
    <main className="handover-view">
      <h2>Übergaben</h2>
      <div className="handover-list">
        {handovers.map(handover => (
          <HandoverRow key={handover.area.id} project={project} handover={handover} onOpen={() => onOpenArea(handover.area.id)} />
        ))}
        {handovers.length === 0 && <p className="muted">Keine Übergaben in Arbeit.</p>}
      </div>
    </main>
  );
}

function HandoverRow({ project, handover, onOpen }: { project: Project; handover: Handover; onOpen: () => void }) {
  const { area, path, fromIds, toIds } = handover;

  return (
    <button className="card handover-item" onClick={onOpen}>
      {path.length > 0 && <span className="path">{path.join(" › ")}</span>}
      <span className="card-title">{area.name}</span>
      <span className="muted small">Gewicht {formatCount(area.weight)}</span>
      <span className="handover-flow">
        <MemberNames project={project} ids={fromIds} />
        <span aria-label="an">→</span>
        <MemberNames project={project} ids={toIds} />
      </span>
    </button>
  );
}

function MemberNames({ project, ids }: { project: Project; ids: string[] }) {
  if (ids.length === 0) return <span className="muted">niemand</span>;
  return (
    <span className="handover-members">
      {ids.map(id => <span key={id} className="dot" style={{ background: memberColor(project, id) }} />)}
      {namesOf(project, ids)}
    </span>
  );
}
