import {memberName, Project} from "./project";

/** Display helpers for members and numbers. UI texts are German for now, i18n comes later. */

const PALETTE = ["#4f7cac", "#c27c5a", "#6a9a76", "#9a79b0", "#c2a14f", "#5ea3a3"];


export function memberColor(project: Project, id: string): string {
  const index = project.members.findIndex(m => m.id === id);
  return PALETTE[(index === -1 ? 0 : index) % PALETTE.length] ?? "#888888";
}

/** The color of a share: a member's color, or grey for "none". */
export function shareColor(project: Project, key: string): string {
  return key === "none" ? "var(--none)" : memberColor(project, key);
}

export function shareLabel(project: Project, key: string): string {
  return key === "none" ? "Niemand" : memberName(project, key);
}

export function formatCount(value: number): string {
  return String(Math.round(value * 10) / 10).replace(".", ",");
}
