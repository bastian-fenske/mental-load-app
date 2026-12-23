import type { Dispatch, ReactNode } from "react";
import { formatCount, memberColor, shareColor, shareLabel } from "../../domain/labels";
import type { Action } from "../../state/projectReducer";
import type { SaveState } from "../../state/useProjectStore";
import { DataMenu } from "./DataMenu";
import { ThemeSelector } from "./ThemeSelector";
import {Project} from "../../domain/project";
import {distributionOf, handoversOf, Share} from "../../domain/ownership";

export const APP_NAME = "Mental Load App";

export type View = "structure" | "responsibilities" | "handovers" | `member:${string}`;

export function Header({ project, view, saveState, onViewChange, onOpenMembers, dispatch, canUndo, canRedo, onUndo, onRedo }: {
  project: Project;
  view: View;
  saveState: SaveState;
  onViewChange: (view: View) => void;
  onOpenMembers: () => void;
  dispatch: Dispatch<Action>;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}) {
  const handoverCount = handoversOf(project.children).length;
  const tab = (id: View, content: ReactNode) => (
    <button key={id} role="tab" aria-selected={view === id} className={view === id ? "tab active" : "tab"} onClick={() => onViewChange(id)}>
      {content}
    </button>
  );
  return (
    <header className="header">
      <h1>{APP_NAME}</h1>
      <div className="tabs" role="tablist">
        {project.members.map(m => tab(`member:${m.id}`, (
          <>
            <span className="dot" style={{ background: memberColor(project, m.id) }} />{m.name}
          </>
        )))}
        {project.members.length > 0 && <span className="tab-sep" aria-hidden="true" />}
        {tab("structure", "Struktur")}
        {tab("responsibilities", "Zuständigkeiten")}
        {tab("handovers", handoverCount > 0 ? `Übergaben (${handoverCount})` : "Übergaben")}
      </div>
      <div className="header-actions">
        <SaveIndicator state={saveState} />
        <button className="btn" onClick={onUndo} disabled={!canUndo} title="Rückgängig (Strg/⌘+Z)" aria-label="Rückgängig">↶</button>
        <button className="btn" onClick={onRedo} disabled={!canRedo} title="Wiederholen (Strg/⌘+Umschalt+Z)" aria-label="Wiederholen">↷</button>
        <button className="btn" onClick={onOpenMembers}>Personen ({project.members.length})</button>
        <DataMenu project={project} dispatch={dispatch} />
        <ThemeSelector />
      </div>
    </header>
  );
}

export function DistributionSummary({ project }: { project: Project }) {
  const shares = distributionOf(project, project.children);
  const total = shares.reduce((sum, s) => sum + s.weight, 0);
  if (total === 0) return null;
  return (
    <section className="summary" aria-label="Verteilung nach Gewicht">
      <div className="summary-head">
        <strong>Gewicht</strong>
        <span className="muted">{formatCount(total)} gesamt</span>
      </div>
      <DistributionBar project={project} shares={shares} />
      <ul className="legend">
        {shares.filter(s => s.weight > 0).map(s => (
          <li key={s.key}>
            <span className="dot" style={{ background: shareColor(project, s.key) }} />
            {shareLabel(project, s.key)}: {formatCount(s.weight)}
          </li>
        ))}
      </ul>
    </section>
  );
}

function SaveIndicator({ state }: { state: SaveState }) {
  const text = { saved: "Gespeichert", saving: "Speichert …", error: "Speichern fehlgeschlagen" }[state];
  return <span className={state === "error" ? "save-state error" : "save-state"} role="status">{text}</span>;
}

export function DistributionBar({ project, shares }: { project: Project; shares: Share[] }) {
    const visible = shares.filter(s => s.weight > 0);
    if (visible.length === 0) return null;
    return (
        <div className="bar" role="img" aria-label={visible.map(s => `${shareLabel(project, s.key)}: ${formatCount(s.weight)}`).join(", ")}>
            {visible.map(s => (
                <span key={s.key} className="bar-seg" style={{ flexGrow: s.weight, background: shareColor(project, s.key) }}
                      title={`${shareLabel(project, s.key)}: Gewicht ${formatCount(s.weight)}`} />
            ))}
        </div>
    );
}
