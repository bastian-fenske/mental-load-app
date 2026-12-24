import type {Dispatch, DragEvent, MouseEvent} from "react";
import {useRef, useState} from "react";
import {currentDrag, readDrag, startDrag, useDropTarget, useResetOnDragEnd} from "../shared/dragAndDrop";
import type {DragPayload} from "../shared/dragAndDrop";
import {formatCount, formatPercent} from "../../domain/labels";
import {Category, collectAreas, isArea, isCategory, nodesOnPath, shareOf, weightOf, weightOfList} from "../../domain/tree";
import type {Action} from "../../state/projectReducer";
import {AddInput} from "../shared/controls";
import {AreaIcon, FolderIcon} from "../shared/icons";
import {Project} from "../../domain/project";
import {Area} from "../../domain/area";

/**
 * View "Struktur", right side: the sub categories and the areas of the selected category (null = top level).
 * Sub categories and areas are shown mixed, in their stored order, and can be reordered by drag and drop.
 * A sub category card selects its category. Every card shows its weight and its share of the selected category.
 */
export function AreaList({ project, category, dispatch, onOpenArea, onSelectCategory }: {
  project: Project;
  category: Category | null;
  dispatch: Dispatch<Action>;
  onOpenArea: (id: string) => void;
  onSelectCategory: (id: string | null) => void;
}) {
  const parentId = category ? category.id : null;
  const siblings = category ? category.children : project.children;
  const areas = siblings.filter(isArea);
  const [isOver, dropProps] = useDropTarget(["area", "category"],
    data => dispatch({ type: "moveNode", id: data.id, parentId, anchorId: null, position: "after" }),
    drag => fitsLevel(drag, parentId));
  const here = weightOfList(areas);
  const total = weightOfList(siblings);
  const nodes = category ? (nodesOnPath(project.children, category.id) ?? []) : [];
  const path = nodes.map(n => n.name).join(" › ");
  const parent = nodes[nodes.length - 2];

  return (
    <main className="content">
      <header className="content-head">
        <div className="content-title">
          {category && <ParentButton name={parent?.name ?? "Alle Bereiche"} onClick={() => onSelectCategory(parent?.id ?? null)} />}
          <h2>{category ? category.name : "Alle Bereiche"}</h2>
        </div>
        <p className="muted small">
          {path && <>{path} · </>}
          {areas.length === 1 ? "1 Bereich" : `${areas.length} Bereiche`} hier, Gewicht {formatCount(here)}
          {total !== here && <>, mit Unterkategorien {formatCount(total)}</>}
        </p>
      </header>
      <div className={isOver ? "area-list drop-over" : "area-list"} {...dropProps}>
        {siblings.map(node => isCategory(node)
          ? <CategoryCard key={node.id} category={node} parentId={parentId} share={shareOf(node, total)} dispatch={dispatch} onOpen={onSelectCategory} />
          : <AreaCard key={node.id} area={node} parentId={parentId} share={shareOf(node, total)} dispatch={dispatch} onOpen={onOpenArea} />)}
        {siblings.length === 0 && <p className="empty">Noch keine Bereiche in dieser Kategorie.</p>}
        <AddInput placeholder="+ Bereich hinzufügen" label="Neuer Bereich"
          onAdd={name => dispatch({ type: "addArea", parentId, id: crypto.randomUUID(), name })} />
      </div>
    </main>
  );
}

/** Leads from the selected category one level up. */
function ParentButton({ name, onClick }: { name: string; onClick: () => void }) {
  const label = `Eine Ebene höher: ${name}`;
  return <button className="parent-button" onClick={onClick} title={label} aria-label={label}>↑</button>;
}

/** A sub category of the shown level. Clicking it selects it in the tree. */
function CategoryCard({ category, parentId, share, dispatch, onOpen }: {
  category: Category;
  parentId: string | null;
  share: number;
  dispatch: Dispatch<Action>;
  onOpen: (id: string) => void;
}) {
  const { cardRef, dropClass, dropProps, gripProps } = useSortableCard("category", category.id, parentId, dispatch);
  const count = collectAreas(category.children).length;
  return (
    <article ref={cardRef} className={`area-card category-card ${dropClass}`} onClick={() => onOpen(category.id)} {...dropProps}>
      <span className="grip" {...gripProps} title="Kategorie verschieben">⠿</span>
      <FolderIcon />
      <div className="area-main">
        <h3>{category.name}</h3>
        <p className="muted small card-note">{count === 1 ? "1 Bereich" : `${count} Bereiche`}</p>
        <WeightShare weight={weightOf(category)} share={share} />
      </div>
    </article>
  );
}

function AreaCard({ area, parentId, share, dispatch, onOpen }: {
  area: Area;
  parentId: string | null;
  share: number;
  dispatch: Dispatch<Action>;
  onOpen: (id: string) => void;
}) {
  const { cardRef, dropClass, dropProps, gripProps } = useSortableCard("area", area.id, parentId, dispatch);
  return (
    <article ref={cardRef} className={`area-card ${dropClass}`} onClick={() => onOpen(area.id)} {...dropProps}>
      <span className="grip" {...gripProps} title="Bereich verschieben">⠿</span>
      <AreaIcon />
      <div className="area-main">
        <h3>{area.name}</h3>
        {area.outcome && <p className="outcome">{area.outcome}</p>}
        {area.notes && <p className="muted small card-note">Mit Notizen</p>}
        <WeightShare weight={area.weight} share={share} />
      </div>
    </article>
  );
}

/** Weight of a card and its share (0 to 1) of the selected category, as a bar and a percentage. */
function WeightShare({ weight, share }: { weight: number; share: number }) {
  return (
    <div className="share">
      <span className="share-weight">Gewicht {formatCount(weight)}</span>
      <span className="share-track" aria-hidden="true">
        <span className="share-fill" style={{ width: `${share * 100}%` }} />
      </span>
      <span className="share-percent" title="Anteil an der gewählten Kategorie">{formatPercent(share)}</span>
    </div>
  );
}

/**
 * Reordering of categories and areas within the shown level.
 * The grip drags the card. The upper half of a card drops before it, the lower half after it. A line marks the gap.
 */
function useSortableCard(
  kind: "category" | "area",
  id: string,
  parentId: string | null,
  dispatch: Dispatch<Action>,
) {
  const cardRef = useRef<HTMLElement>(null);
  const [zone, setZone] = useState<"before" | "after" | null>(null);
  useResetOnDragEnd(zone !== null, () => setZone(null));

  const dropProps = {
    onDragOver: (e: DragEvent<HTMLElement>): void => {
      const drag = currentDrag();
      if (!fitsLevel(drag, parentId)) return;
      e.preventDefault();
      setZone(drag.id === id ? null : zoneAt(e));
    },
    onDragLeave: (e: DragEvent<HTMLElement>): void => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setZone(null);
    },
    onDrop: (e: DragEvent<HTMLElement>): void => {
      const data = readDrag(e);
      if (!fitsLevel(data, parentId)) return;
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

/** Areas are accepted from anywhere, categories only from the shown level, so the tree cannot move one in here. */
function fitsLevel(drag: DragPayload | null, parentId: string | null): drag is DragPayload {
  return drag?.kind === "area" || (drag?.kind === "category" && drag.fromParentId === parentId);
}

function zoneAt(e: DragEvent<HTMLElement>): "before" | "after" {
  const rect = e.currentTarget.getBoundingClientRect();
  return e.clientY - rect.top < rect.height / 2 ? "before" : "after";
}
