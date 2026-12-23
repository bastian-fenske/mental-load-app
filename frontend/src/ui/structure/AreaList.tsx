import type {Dispatch, DragEvent, MouseEvent} from "react";
import {useRef, useState} from "react";
import {currentDrag, readDrag, startDrag, useDropTarget, useResetOnDragEnd} from "../shared/dragAndDrop";
import type {DragPayload} from "../shared/dragAndDrop";
import {formatCount} from "../../domain/labels";
import {categoriesOf, Category, collectAreas, isArea, nodesOnPath, weightOf, weightOfList} from "../../domain/tree";
import type {Action} from "../../state/projectReducer";
import {AddInput} from "../shared/controls";
import {Project} from "../../domain/project";
import {Area} from "../../domain/area";

/**
 * View "Struktur", right side: the sub categories and the areas of the selected category (null = top level).
 * The sub categories come first as cards that select them, so a level without own areas is not empty.
 * On the top level the category cards can be reordered by drag and drop.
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
        {subCategories.map(sub => <CategoryCard key={sub.id} category={sub} sortable={parentId === null} dispatch={dispatch} onOpen={onSelectCategory} />)}
        {areas.map(area => <AreaCard key={area.id} area={area} parentId={parentId} dispatch={dispatch} onOpen={onOpenArea} />)}
        {areas.length === 0 && subCategories.length === 0 && <p className="empty">Noch keine Bereiche in dieser Kategorie.</p>}
        <AddInput placeholder="+ Bereich hinzufügen" label="Neuer Bereich"
          onAdd={name => dispatch({ type: "addArea", parentId, id: crypto.randomUUID(), name })} />
      </div>
    </main>
  );
}

/** A sub category of the shown level. Clicking it selects it in the tree. A sortable card has a grip; moving it elsewhere stays in the tree. */
function CategoryCard({ category, sortable, dispatch, onOpen }: {
  category: Category;
  sortable: boolean;
  dispatch: Dispatch<Action>;
  onOpen: (id: string) => void;
}) {
  const { cardRef, dropClass, dropProps, gripProps } = useSortableCard("category", category.id, null, sortable, dispatch);
  const count = collectAreas(category.children).length;
  return (
    <article ref={cardRef} className={`area-card category-card ${dropClass}`} onClick={() => onOpen(category.id)} {...dropProps}>
      {sortable && <span className="grip" {...gripProps} title="Kategorie verschieben">⠿</span>}
      <div className="area-main">
        <h3>{category.name}</h3>
        <p className="muted small" style={{ margin: ".25rem 0 0" }}>
          {count === 1 ? "1 Bereich" : `${count} Bereiche`}, Gewicht {formatCount(weightOf(category))}
        </p>
      </div>
    </article>
  );
}

function AreaCard({ area, parentId, dispatch, onOpen }: {
  area: Area;
  parentId: string | null;
  dispatch: Dispatch<Action>;
  onOpen: (id: string) => void;
}) {
  const { cardRef, dropClass, dropProps, gripProps } = useSortableCard("area", area.id, parentId, true, dispatch);
  return (
    <article ref={cardRef} className={`area-card ${dropClass}`} onClick={() => onOpen(area.id)} {...dropProps}>
      <span className="grip" {...gripProps} title="Bereich verschieben">⠿</span>
      <div className="area-main">
        <h3>{area.name}</h3>
        {area.outcome && <p className="outcome">{area.outcome}</p>}
        {area.notes && <p className="muted small" style={{ margin: ".25rem 0 0" }}>Mit Notizen</p>}
      </div>
    </article>
  );
}

/**
 * Reordering of the cards of one kind within the shown level.
 * The grip drags the card. The upper half of a card drops before it, the lower half after it. A line marks the gap.
 * Category cards only accept categories of their own level, so a drag from the tree cannot move a category in here.
 */
function useSortableCard(
  kind: "category" | "area",
  id: string,
  parentId: string | null,
  enabled: boolean,
  dispatch: Dispatch<Action>,
) {
  const cardRef = useRef<HTMLElement>(null);
  const [zone, setZone] = useState<"before" | "after" | null>(null);
  useResetOnDragEnd(zone !== null, () => setZone(null));

  const accepts = (drag: DragPayload | null): drag is DragPayload =>
    enabled && drag?.kind === kind && (drag.kind !== "category" || drag.fromParentId === parentId);

  const dropProps = {
    onDragOver: (e: DragEvent<HTMLElement>): void => {
      const drag = currentDrag();
      if (!accepts(drag)) return;
      e.preventDefault();
      setZone(drag.id === id ? null : zoneAt(e));
    },
    onDragLeave: (e: DragEvent<HTMLElement>): void => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setZone(null);
    },
    onDrop: (e: DragEvent<HTMLElement>): void => {
      const data = readDrag(e);
      if (!accepts(data)) return;
      const position = zoneAt(e);
      setZone(null);
      e.preventDefault();
      e.stopPropagation();
      if (data.id !== id) dispatch({ type: "moveNode", id: data.id, parentId, anchorId: id, position });
    },
  };
  const gripProps = {
    draggable: true,
    onClick: (e: MouseEvent) => e.stopPropagation(),
    onDragStart: (e: DragEvent<HTMLElement>): void => {
      startDrag(e, { kind, id, fromParentId: parentId });
      if (cardRef.current) e.dataTransfer.setDragImage(cardRef.current, 24, 16);
    },
  };
  return { cardRef, dropClass: zone ? `drop-${zone}` : "", dropProps, gripProps };
}

function zoneAt(e: DragEvent<HTMLElement>): "before" | "after" {
  const rect = e.currentTarget.getBoundingClientRect();
  return e.clientY - rect.top < rect.height / 2 ? "before" : "after";
}
