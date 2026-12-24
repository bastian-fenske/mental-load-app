import { formatCount, memberColor } from "../../domain/labels";
import { collectAreas } from "../../domain/tree";
import {bearersOf, ownersOf} from "../../domain/ownership";
import {Member} from "../../domain/member";
import {namesOf, Project} from "../../domain/project";

type Entry = ReturnType<typeof collectAreas>[number];

/** Read-only list of everything one person carries. */
export function MemberView({ project, member }: { project: Project; member: Member }) {
  const entries = collectAreas(project.children);
  const owned = entries.filter(e => ownersOf(e.area).includes(member.id));
  const staying = owned.filter(e => !e.area.ownership?.handoverTo);
  const outgoing = owned.filter(e => !!e.area.ownership?.handoverTo);
  const incoming = entries.filter(e => e.area.ownership?.handoverTo?.includes(member.id) && !ownersOf(e.area).includes(member.id));
  const total = entries
    .filter(e => bearersOf(e.area).includes(member.id))
    .reduce((sum, e) => sum + e.area.weight / bearersOf(e.area).length, 0);

  return (
    <main className="member-view">
      <h2><span className="dot" style={{ background: memberColor(project, member.id) }} />{member.name}</h2>
      <p className="muted" style={{ margin: 0 }}>{staying.length + incoming.length} Bereiche, Gewicht {formatCount(total)}</p>
      <div className="read-list">
        {staying.map(entry => <ReadOnlyArea key={entry.area.id} project={project} entry={entry} memberId={member.id} />)}
        {owned.length === 0 && <p className="muted">Keine Bereiche zugeordnet.</p>}
      </div>
      {outgoing.length > 0 && (
        <>
          <h3>Geht per Übergabe</h3>
          <div className="read-list">
            {outgoing.map(entry => <ReadOnlyArea key={entry.area.id} project={project} entry={entry} memberId={member.id} />)}
          </div>
        </>
      )}
      {incoming.length > 0 && (
        <>
          <h3>Kommt per Übergabe</h3>
          <div className="read-list">
            {incoming.map(entry => <ReadOnlyArea key={entry.area.id} project={project} entry={entry} memberId={member.id} incoming />)}
          </div>
        </>
      )}
    </main>
  );
}

function ReadOnlyArea({ project, entry, memberId, incoming }: { project: Project; entry: Entry; memberId: string; incoming?: boolean }) {
  const { area, path } = entry;
  const owners = ownersOf(area);
  const bearers = bearersOf(area);
  const counts = bearers.includes(memberId);
  const share = counts ? area.weight / bearers.length : area.weight;
  const others = bearers.filter(id => id !== memberId);
  const handingOver = !incoming && !!area.ownership?.handoverTo;

  return (
    <details className={handingOver ? "read-item handing-over" : "read-item"}>
      <summary>
        <span className="read-title">{[...path, area.name].join(" › ")}</span>
        <span className="read-meta">
          Gewicht {formatCount(share)}
          {counts && others.length > 0 && <> (von {formatCount(area.weight)}, geteilt mit {namesOf(project, others)})</>}
        </span>
      </summary>
      <div className="read-body">
        {incoming && <p className="handover-tag">Übergabe von {namesOf(project, owners) || "niemandem"}</p>}
        {handingOver && <p className="handover-tag">→ Übergabe an {namesOf(project, area.ownership?.handoverTo ?? [])}</p>}
        {area.outcome && <p>{area.outcome}</p>}
        {area.notes && <p className="notes muted">{area.notes}</p>}
        {!area.outcome && !area.notes && <p className="muted small">Noch keine Beschreibung.</p>}
      </div>
    </details>
  );
}
