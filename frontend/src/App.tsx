import { useEffect, useState } from "react";
import { AreaList } from "./ui/structure/AreaList";
import { CategoryTree } from "./ui/CategoryTree";
import { AreaEditDialog } from "./ui/structure/AreaEditDialog";
import { MembersDialog } from "./ui/header/MembersDialog";
import { OwnershipDialog } from "./ui/assignment/OwnershipDialog";
import { APP_NAME, DistributionSummary, Header } from "./ui/header/Header";
import type { View } from "./ui/header/Header";
import { MemberView } from "./ui/memberView/MemberView";
import { HandoversView } from "./ui/handovers/HandoversView";
import { ResponsibilitiesBoard } from "./ui/assignment/ResponsibilitiesBoard";
import { useClearDragOnEnd } from "./ui/shared/dragAndDrop";
import { useUndoShortcuts } from "./ui/shared/useUndoShortcuts";
import { useCollapsedCategories } from "./ui/shared/useCollapsedCategories";
import { useOutsideClickClosesMenus } from "./ui/shared/useOutsideClickClosesMenus";
import { findNode, isArea, isCategory, nodesOnPath } from "./domain/tree";
import { useProjectStore } from "./state/useProjectStore";
import type { ProjectStore } from "./state/useProjectStore";

export function App() {
  const store = useProjectStore();
  useClearDragOnEnd();
  useOutsideClickClosesMenus();
  useEffect(() => {
    document.title = APP_NAME;
  }, []);

  switch (store.phase.kind) {
    case "loading":
      return <p className="status-screen">Lade …</p>;
    case "invalid":
      return <InvalidDataScreen message={store.phase.message} onStartWithSample={store.startWithSample} />;
    case "ready":
      return <Workspace store={store} offline={store.phase.offline} />;
  }
}

type Dialog = { type: "area" | "ownership"; id: string } | { type: "members" } | null;

function Workspace({ store, offline }: { store: ProjectStore; offline: boolean }) {
  const { project, dispatch, saveState, canUndo, canRedo, undo, redo } = store;
  useUndoShortcuts(undo, redo);
  const [view, setView] = useState<View>("structure");
  const [selectedId, setSelectedId] = useState<string | null>(null); // selected category, null = everything
  const [dialog, setDialog] = useState<Dialog>(null);
  const collapsedCategories = useCollapsedCategories();

  const selectedMember = view.startsWith("member:") ? project.members.find(m => m.id === view.slice("member:".length)) : undefined;
  const activeView: View = view.startsWith("member:") && !selectedMember ? "structure" : view;
  const mode = activeView === "responsibilities" ? "responsibilities" : "structure";

  const found = selectedId ? findNode(project.children, selectedId) : null;
  const category = found && isCategory(found) ? found : null;
  const dialogNode = dialog && dialog.type !== "members" ? findNode(project.children, dialog.id) : null;
  const dialogArea = dialogNode && isArea(dialogNode) ? dialogNode : null;
  const closeDialog = (): void => setDialog(null);
  // Selecting outside the tree also opens the category and its ancestors there.
  const selectAndReveal = (id: string | null): void => {
    setSelectedId(id);
    if (id) collapsedCategories.expand(...(nodesOnPath(project.children, id) ?? []).map(node => node.id));
  };

  return (
    <div className="app">
      {offline && (
        <div className="banner warn" role="alert">Der Server ist nicht erreichbar. Änderungen werden nicht gespeichert. Mit „Daten“ lässt sich der Stand als JSON sichern.</div>
      )}
      <Header project={project} view={activeView}
        saveState={offline ? "error" : saveState} onViewChange={setView} onOpenMembers={() => setDialog({ type: "members" })} dispatch={dispatch}
        canUndo={canUndo} canRedo={canRedo} onUndo={undo} onRedo={redo} />
      <DistributionSummary project={project} />
      {selectedMember ? (
        <MemberView project={project} member={selectedMember} />
      ) : activeView === "handovers" ? (
        <HandoversView project={project} onOpenArea={id => setDialog({ type: "ownership", id })} />
      ) : (
        <div className="workspace">
          <CategoryTree project={project} mode={mode} selectedId={category ? category.id : null} onSelect={setSelectedId} dispatch={dispatch}
            collapsedCategories={collapsedCategories} />
          {mode === "structure" ? (
            <AreaList project={project} category={category} dispatch={dispatch} onOpenArea={id => setDialog({ type: "area", id })} onSelectCategory={selectAndReveal} />
          ) : (
            <ResponsibilitiesBoard project={project} category={category} dispatch={dispatch} onOpenArea={id => setDialog({ type: "ownership", id })} />
          )}
        </div>
      )}
      {dialogArea && dialog?.type === "area" && <AreaEditDialog key={dialogArea.id} project={project} area={dialogArea} dispatch={dispatch} onClose={closeDialog} />}
      {dialogArea && dialog?.type === "ownership" && <OwnershipDialog project={project} area={dialogArea} dispatch={dispatch} onClose={closeDialog} />}
      {dialog?.type === "members" && <MembersDialog project={project} dispatch={dispatch} onClose={closeDialog} />}
    </div>
  );
}

function InvalidDataScreen({ message, onStartWithSample }: { message: string; onStartWithSample: () => void }) {
  return (
    <main className="status-screen">
      <h1>Gespeicherte Daten nicht lesbar</h1>
      <p>Die Daten auf dem Server passen nicht zum erwarteten Format: {message}</p>
      <p className="muted">Auf dem Server liegen Backups. Wer mit Beispieldaten startet, überschreibt beim ersten Ändern den gespeicherten Stand.</p>
      <div className="row">
        <button className="btn primary" onClick={onStartWithSample}>Mit Beispieldaten starten</button>
      </div>
    </main>
  );
}
