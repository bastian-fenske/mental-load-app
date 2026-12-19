import type {Dispatch} from "react";
import {startDrag, useDropTarget} from "../shared/dragAndDrop";
import {formatCount, shareColor} from "../../domain/labels";
import {Category, collectAreas, findNode, isArea} from "../../domain/tree";
import type {Action} from "../../state/projectReducer";
import {memberName, namesOf, Project} from "../../domain/project";
import {ownersOf} from "../../domain/ownership";

type Entry = ReturnType<typeof collectAreas>[number];

/** View "Zuständigkeiten": the areas of the selected category (and below) in one column per person. */
export function ResponsibilitiesBoard({ project, category, dispatch, onOpenArea }: {
  project: Project;
  category: Category | null;
  dispatch: Dispatch<Action>;
  onOpenArea: (id: string) => void;
}) {
  const entries = collectAreas(category ? category.children : project.children);
  const columnKeys = ["none", ...project.members.map(m => m.id)];

  return (
    <main className="content">
      <header className="content-head">
        <h2>{category ? category.name : "Alle Bereiche"}</h2>
        <p className="muted small">
          {entries.length === 1 ? "1 Bereich" : `${entries.length} Bereiche`}, auch aus Unterkategorien. Karten auf eine Person ziehen oder anklicken.
        </p>
      </header>
      <div className="columns">
        {columnKeys.map(key => (
          <PersonColumn key={key} columnKey={key} project={project} entries={entries} dispatch={dispatch} onOpenArea={onOpenArea} />
        ))}
      </div>
    </main>
  );
}

function PersonColumn({ columnKey, project, entries, dispatch, onOpenArea }: {
  columnKey: string;
  project: Project;
  entries: Entry[];
  dispatch: Dispatch<Action>;
  onOpenArea: (id: string) => void;
}) {
  const cards = entries.filter(e => (columnKey === "none" ? ownersOf(e.area).length === 0 : ownersOf(e.area).includes(columnKey)));
  const ghosts = entries.filter(e => columnKey !== "none" && !!e.area.ownership?.handoverTo?.includes(columnKey) && !ownersOf(e.area).includes(columnKey));

  const [isOver, dropProps] = useDropTarget("assign", data => {
    if (data.fromKey === columnKey) return;
    const node = findNode(project.children, data.id);
    if (!node || !isArea(node)) return;
    dispatch({ type: "setOwners", id: data.id, memberIds: moveOwner(ownersOf(node), data.fromKey, columnKey) });
  });

  const title = columnKey === "none" ? "Niemand" : memberName(project, columnKey);
  const weight = cards.reduce((sum, e) => sum + e.area.weight, 0);

  return (
    <section className={isOver ? "column drop-over" : "column"} {...dropProps}>
      <div className="column-header">
        <h3 style={{ margin: 0, padding: ".2rem .35rem", flex: 1 }}>
          <span className="dot" style={{ background: shareColor(project, columnKey) }} />{title}
        </h3>
        <span className="muted small">Gewicht {formatCount(weight)}</span>
      </div>
      <div className="column-body">
        {cards.map(entry => <OwnershipCard key={entry.area.id} project={project} entry={entry} columnKey={columnKey} onOpenArea={onOpenArea} />)}
        {ghosts.map(entry => <OwnershipCard key={`ghost-${entry.area.id}`} ghost project={project} entry={entry} columnKey={columnKey} onOpenArea={onOpenArea} />)}
        {cards.length + ghosts.length === 0 && <p className="empty">Nichts in dieser Spalte</p>}
      </div>
    </section>
  );
}

function OwnershipCard({ project, entry, columnKey, ghost, onOpenArea }: {
  project: Project;
  entry: Entry;
  columnKey: string;
  ghost?: boolean;
  onOpenArea: (id: string) => void;
}) {
  const { area, path } = entry;

  return (
    <article className={ghost ? "card ghost" : "card"} draggable={!ghost} onClick={() => onOpenArea(area.id)}
      onDragStart={e => startDrag(e, { kind: "assign", id: area.id, fromKey: columnKey })}>
      {path.length > 0 && <p className="path">{path.join(" › ")}</p>}
      <h3>{area.name}</h3>
      <p className="muted small">Gewicht {formatCount(area.weight)}</p>
      {ghost && <p className="handover-tag">Übergabe kommt von {namesOf(project, ownersOf(area)) || "niemandem"}</p>}
      {!ghost && area.ownership?.handoverTo && <p className="handover-tag">→ Übergabe an {namesOf(project, area.ownership.handoverTo)}</p>}
    </article>
  );
}

function moveOwner(ownerIds: string[], fromKey: string, toKey: string): string[] {
  if (fromKey === toKey) return ownerIds;
  const without = ownerIds.filter(id => id !== fromKey);
  if (toKey === "none") return without;
  return without.includes(toKey) ? without : [...without, toKey];
}
