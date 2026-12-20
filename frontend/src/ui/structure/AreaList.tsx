import type {Dispatch, DragEvent} from "react";
import {useRef, useState} from "react";
import {currentDrag, readDrag, startDrag, useDropTarget, useResetOnDragEnd} from "../shared/dragAndDrop";
import {formatCount} from "../../domain/labels";
import {categoriesOf, Category, collectAreas, isArea, nodesOnPath, weightOf, weightOfList} from "../../domain/tree";
import type {Action} from "../../state/projectReducer";
import {AddInput} from "../shared/controls";
import {Project} from "../../domain/project";
import {Area} from "../../domain/area";

/**
 * View "Struktur", right side: the sub categories and the areas of the selected category (null = top level).
 * The sub categories come first as cards that select them, so a level without own areas is not empty.
 */
export function AreaList({ project, category, dispatch, onOpenArea, onSelectCategory }: {
  project: Project;
  category: Category | null;
  dispatch: Dispatch<Action>;
  onOpenArea: (id: string) => void;
  onSelectCategory: (id: string) => void;
}) {
  const parentId = category ? category.id : null;
  const siblings = category ? category.children : project.children;
  const subCategories = categoriesOf(siblings);
  const areas = siblings.filter(isArea);
  const [isOver, dropProps] = useDropTarget("area", data =>
    dispatch({ type: "moveNode", id: data.id, parentId, anchorId: null, position: "after" }));
  const here = weightOfList(areas);
  const total = weightOfList(siblings);
  const path = category ? (nodesOnPath(project.children, category.id) ?? []).map(n => n.name).join(" › ") : "";

  return (
    <main className="content">
      <header className="content-head">
        <h2>{category ? category.name : "Alle Bereiche"}</h2>
        <p className="muted small">
          {path && <>{path} · </>}
          {areas.length === 1 ? "1 Bereich" : `${areas.length} Bereiche`} hier, Gewicht {formatCount(here)}
          {total !== here && <>, mit Unterkategorien {formatCount(total)}</>}
        </p>
      </header>
      <div className={isOver ? "area-list drop-over" : "area-list"} {...dropProps}>
        {subCategories.map(sub => <CategoryCard key={sub.id} category={sub} onOpen={onSelectCategory} />)}
        {areas.map(area => <AreaCard key={area.id} area={area} parentId={parentId} dispatch={dispatch} onOpen={onOpenArea} />)}
        {areas.length === 0 && subCategories.length === 0 && <p className="empty">Noch keine Bereiche in dieser Kategorie.</p>}
        <AddInput placeholder="+ Bereich hinzufügen" label="Neuer Bereich"
          onAdd={name => dispatch({ type: "addArea", parentId, id: crypto.randomUUID(), name })} />
      </div>
    </main>
  );
}

/** A sub category of the shown level. Clicking it selects it in the tree. Moving stays in the tree. */
function CategoryCard({ category, onOpen }: { category: Category; onOpen: (id: string) => void }) {
  const count = collectAreas(category.children).length;
  return (
    <article className="area-card category-card" onClick={() => onOpen(category.id)}>
      <div className="area-main">
        <h3>{category.name}</h3>
        <p className="muted small" style={{ margin: ".25rem 0 0" }}>
          {count === 1 ? "1 Bereich" : `${count} Bereiche`}, Gewicht {formatCount(weightOf(category))}
        </p>
      </div>
    </article>
  );
}

/** The grip drags the card. The upper half of a card drops before it, the lower half after it. A line marks the gap. */
function AreaCard({ area, parentId, dispatch, onOpen }: {
  area: Area;
  parentId: string | null;
  dispatch: Dispatch<Action>;
  onOpen: (id: string) => void;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const [zone, setZone] = useState<"before" | "after" | null>(null);
  useResetOnDragEnd(zone !== null, () => setZone(null));

  const onDragOver = (e: DragEvent<HTMLElement>): void => {
    const drag = currentDrag();
    if (drag?.kind !== "area") return;
    e.preventDefault();
    setZone(drag.id === area.id ? null : zoneAt(e));
  };
  const onDragLeave = (e: DragEvent<HTMLElement>): void => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setZone(null);
  };
  const onDrop = (e: DragEvent<HTMLElement>): void => {
    const data = readDrag(e);
    if (!data || data.kind !== "area") return;
    const position = zoneAt(e);
    setZone(null);
    e.preventDefault();
    e.stopPropagation();
    if (data.id !== area.id) dispatch({ type: "moveNode", id: data.id, parentId, anchorId: area.id, position });
  };
  const onGripDragStart = (e: DragEvent<HTMLElement>): void => {
    startDrag(e, { kind: "area", id: area.id, fromParentId: parentId });
    if (cardRef.current) e.dataTransfer.setDragImage(cardRef.current, 24, 16);
  };

  return (
    <article ref={cardRef} className={zone ? `area-card drop-${zone}` : "area-card"} onClick={() => onOpen(area.id)}
      onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      <span className="grip" draggable onDragStart={onGripDragStart} onClick={e => e.stopPropagation()} title="Bereich verschieben">⠿</span>
      <div className="area-main">
        <h3>{area.name}</h3>
        {area.outcome && <p className="outcome">{area.outcome}</p>}
        {area.notes && <p className="muted small" style={{ margin: ".25rem 0 0" }}>Mit Notizen</p>}
      </div>
    </article>
  );
}

function zoneAt(e: DragEvent<HTMLElement>): "before" | "after" {
  const rect = e.currentTarget.getBoundingClientRect();
  return e.clientY - rect.top < rect.height / 2 ? "before" : "after";
}
