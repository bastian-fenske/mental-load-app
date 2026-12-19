import { useState } from "react";
import type { DragEvent, Dispatch } from "react";
import { currentDrag, readDrag, startDrag, useHoverActivate, useResetOnDragEnd } from "./shared/dragAndDrop";
import type { DragPayload } from "./shared/dragAndDrop";
import { formatCount } from "../domain/labels";
import {categoriesOf, Category, collectAreas, isInside, weightOf, weightOfList} from "../domain/tree";
import type { Action } from "../state/projectReducer";
import { AddInput, closeMenu } from "./shared/controls";
import {Project} from "../domain/project";

/**
 * The category tree on the left of "Struktur" and "Zuständigkeiten".
 * In "Struktur" it is edited by drag and drop; in "Zuständigkeiten" it only selects.
 */

type Mode = "structure" | "responsibilities";
type DropZone = "into" | "before" | "after";

interface TreeContext {
  project: Project;
  mode: Mode;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  dispatch: Dispatch<Action>;
  collapsed: Set<string>;
  toggle: (id: string) => void;
  expand: (id: string) => void;
  /** Id of the category that gets a new sub category, "root" for the top level. */
  adding: string | null;
  setAdding: (id: string | null) => void;
}

export function CategoryTree({ project, mode, selectedId, onSelect, dispatch }: {
  project: Project;
  mode: Mode;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  dispatch: Dispatch<Action>;
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [adding, setAdding] = useState<string | null>(null);

  const toggle = (id: string): void => setCollapsed(prev => withToggled(prev, id));
  const expand = (id: string): void => setCollapsed(prev => (prev.has(id) ? withToggled(prev, id) : prev));
  const ctx: TreeContext = { project, mode, selectedId, onSelect, dispatch, collapsed, toggle, expand, adding, setAdding };

  return (
    <aside className="tree" aria-label="Kategorien">
      <h2 className="tree-title">Kategorien</h2>
      <ul className="tree-list">
        <CategoryRow node={null} parentId={null} depth={0} ctx={ctx} />
      </ul>
      {mode === "structure" && (
        <div className="tree-footer">
          <AddInput placeholder="+ Kategorie hinzufügen" label="Neue Kategorie"
            onAdd={name => dispatch({ type: "addCategory", parentId: null, id: crypto.randomUUID(), name })} />
        </div>
      )}
    </aside>
  );
}

/**
 * One row of the tree. node === null is the root row ("Alle Bereiche").
 * Drop zones for a dragged category: top quarter before, bottom quarter after, the middle into.
 * A dragged area always goes into the category. Resting on a collapsed row expands it.
 */
function CategoryRow({ node, parentId, depth, ctx }: { node: Category | null; parentId: string | null; depth: number; ctx: TreeContext }) {
  const { project, mode, selectedId, onSelect, dispatch, collapsed, toggle, expand, adding, setAdding } = ctx;
  const id = node ? node.id : null;
  const subCategories = categoriesOf(node ? node.children : project.children);
  const isCollapsed = node !== null && collapsed.has(node.id);
  const editable = mode === "structure";
  const [zone, setZone] = useState<DropZone | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [expanding, expandProps] = useHoverActivate(
    drag => isCollapsed && !!drag && (drag.kind === "area" || drag.kind === "category"),
    () => { if (id) expand(id); },
  );
  useResetOnDragEnd(zone !== null, () => setZone(null));

  const onDragOver = (e: DragEvent<HTMLDivElement>): void => {
    expandProps.onDragOver();
    const next = treeDropZone(e, currentDrag(), node, project);
    if (next) e.preventDefault();
    setZone(next);
  };
  const onDragLeave = (e: DragEvent<HTMLDivElement>): void => {
    expandProps.onDragLeave(e);
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setZone(null);
  };
  const onDrop = (e: DragEvent<HTMLDivElement>): void => {
    expandProps.onDrop();
    const data = readDrag(e);
    const target = data ? treeDropZone(e, data, node, project) : null;
    setZone(null);
    if (!data || !target || data.kind === "assign") return;
    e.preventDefault();
    e.stopPropagation();
    if (target === "into") {
      if (data.fromParentId !== id) dispatch({ type: "moveNode", id: data.id, parentId: id, anchorId: null, position: "after" });
    } else {
      dispatch({ type: "moveNode", id: data.id, parentId, anchorId: id, position: target });
    }
  };

  const rowClass = ["tree-row", selectedId === id ? "selected" : "", zone ? `zone-${zone}` : "", expanding ? "expanding" : ""]
    .filter(Boolean).join(" ");
  const name = node ? node.name : "Alle Bereiche";
  const weight = node ? weightOf(node) : weightOfList(project.children);
  const addingHere = adding === (id ?? "root");

  return (
    <li>
      <div className={rowClass} style={{ paddingLeft: `${0.2 + depth * 1.05}rem` }}
        draggable={editable && node !== null && !renaming}
        onDragStart={e => { if (id) startDrag(e, { kind: "category", id, fromParentId: parentId }); }}
        onDragEnter={expandProps.onDragEnter} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
        {node && subCategories.length > 0 ? (
          <button className="tree-chevron" onClick={() => toggle(node.id)} aria-label={isCollapsed ? "Aufklappen" : "Zuklappen"} aria-expanded={!isCollapsed}>
            {isCollapsed ? "▸" : "▾"}
          </button>
        ) : (
          <span className="tree-chevron spacer" aria-hidden="true">▸</span>
        )}
        {renaming && node ? (
          <RenameInput value={node.name} onDone={next => {
            setRenaming(false);
            if (next && next !== node.name) dispatch({ type: "renameNode", id: node.id, name: next });
          }} />
        ) : (
          <button className="tree-label" onClick={() => onSelect(id)} aria-current={selectedId === id ? "true" : undefined}>
            <span className="tree-name">{name}</span>
            <span className="tree-weight">{formatCount(weight)}</span>
          </button>
        )}
        <CategoryMenu node={node} mode={mode} project={project} dispatch={dispatch}
          onAddSub={() => { if (id) expand(id); setAdding(id ?? "root"); }} onRename={() => setRenaming(true)} />
      </div>
      {addingHere && (
        <div className="tree-add" style={{ paddingLeft: `${1.5 + depth * 1.05}rem` }}>
          <AddInput placeholder="Name der Unterkategorie" label="Neue Unterkategorie" autoFocus
            onAdd={newName => { dispatch({ type: "addCategory", parentId: id, id: crypto.randomUUID(), name: newName }); setAdding(null); }}
            onCancel={() => setAdding(null)} />
        </div>
      )}
      {!isCollapsed && subCategories.length > 0 && (
        <ul className="tree-list">
          {subCategories.map(c => <CategoryRow key={c.id} node={c} parentId={id} depth={depth + 1} ctx={ctx} />)}
        </ul>
      )}
    </li>
  );
}

function CategoryMenu({ node, mode, project, dispatch, onAddSub, onRename }: {
  node: Category | null;
  mode: Mode;
  project: Project;
  dispatch: Dispatch<Action>;
  onAddSub: () => void;
  onRename: () => void;
}) {
  const name = node ? node.name : "Alle Bereiche";

  if (mode === "structure") {
    if (!node) return null;
    return (
      <details className="menu">
        <summary aria-label={`Menü für ${name}`}>⋯</summary>
        <div className="menu-panel">
          <button onClick={e => { closeMenu(e); onAddSub(); }}>Unterkategorie hinzufügen</button>
          <button onClick={e => { closeMenu(e); onRename(); }}>Umbenennen</button>
          <button className="danger-text" onClick={e => {
            closeMenu(e);
            if (confirmDelete(node)) dispatch({ type: "deleteNode", id: node.id });
          }}>Löschen</button>
        </div>
      </details>
    );
  }

  return (
    <details className="menu">
      <summary aria-label={`Menü für ${name}`}>⋯</summary>
      <div className="menu-panel">
        <label className="menu-field">
          Alle Bereiche darin zuweisen an
          <select value="" onChange={e => {
            const value = e.target.value;
            if (!value) return;
            closeMenu({ currentTarget: e.target });
            dispatch({ type: "assignAll", categoryId: node ? node.id : null, memberIds: value === "none" ? [] : [value] });
          }}>
            <option value="">Person wählen …</option>
            {project.members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            <option value="none">Niemand</option>
          </select>
        </label>
      </div>
    </details>
  );
}

function RenameInput({ value, onDone }: { value: string; onDone: (name: string) => void }) {
  return (
    <input className="tree-rename" defaultValue={value} autoFocus aria-label="Name der Kategorie"
      onFocus={e => e.target.select()}
      onBlur={e => onDone(e.target.value.trim())}
      onKeyDown={e => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          e.currentTarget.value = value;
          e.currentTarget.blur();
        }
      }} />
  );
}

/** Where a dragged item lands on a tree row, or null if the row does not accept it. */
function treeDropZone(e: DragEvent<HTMLElement>, drag: DragPayload | null, node: Category | null, project: Project): DropZone | null {
  if (!drag) return null;
  if (drag.kind === "area") return "into";
  if (drag.kind !== "category") return null;
  if (node === null) return "into";
  if (drag.id === node.id || isInside(project.children, drag.id, node.id)) return null;
  const rect = e.currentTarget.getBoundingClientRect();
  const y = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5;
  if (y < 0.25) return "before";
  if (y > 0.75) return "after";
  return "into";
}

function withToggled(set: Set<string>, id: string): Set<string> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

function confirmDelete(category: Category): boolean {
  const count = collectAreas(category.children).length;
  return count === 0 || window.confirm(`„${category.name}“ mit ${count} Bereichen löschen?`);
}
