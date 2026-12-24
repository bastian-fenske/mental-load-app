import { isArea, removeNode } from "../domain/tree";
import {addNode, assignAll, mapArea, mapNode, moveNode, Project, removeMember} from "../domain/project";
import {Area, withOwnership} from "../domain/area";
import {ownersOf, receiversAmong} from "../domain/ownership";

export type Action =
  | { type: "replaceProject"; project: Project }
  | { type: "addMember"; id: string; name: string }
  | { type: "renameMember"; id: string; name: string }
  | { type: "removeMember"; id: string }
  | { type: "addCategory"; parentId: string | null; id: string; name: string }
  | { type: "addArea"; parentId: string | null; id: string; name: string }
  | { type: "renameNode"; id: string; name: string }
  | { type: "updateArea"; id: string; patch: Partial<Pick<Area, "name" | "weight" | "outcome" | "notes">> }
  | { type: "deleteNode"; id: string }
  | { type: "moveNode"; id: string; parentId: string | null; anchorId: string | null; position: "before" | "after" }
  | { type: "setOwners"; id: string; memberIds: string[] }
  | { type: "startHandover"; id: string; toIds: string[] }
  | { type: "completeHandover"; id: string }
  | { type: "cancelHandover"; id: string }
  | { type: "assignAll"; categoryId: string | null; memberIds: string[] };

export function projectReducer(project: Project, action: Action): Project {
  switch (action.type) {
    case "replaceProject":
      return action.project;

    case "addMember":
      return { ...project, members: [...project.members, { id: action.id, name: action.name }] };
    case "renameMember":
      return { ...project, members: project.members.map(m => (m.id === action.id ? { ...m, name: action.name } : m)) };
    case "removeMember":
      return removeMember(project, action.id);

    case "addCategory":
      return addNode(project, action.parentId, { id: action.id, name: action.name, children: [] });
    case "addArea":
      return addNode(project, action.parentId, { id: action.id, name: action.name, weight: 1, outcome: "", notes: "" });
    case "renameNode":
      return mapNode(project, action.id, n => ({ ...n, name: action.name }));
    case "updateArea":
      return mapNode(project, action.id, n => (isArea(n) ? { ...n, ...action.patch } : n));
    case "deleteNode":
      return { ...project, children: removeNode(project.children, action.id) };
    case "moveNode":
      return moveNode(project, action.id, action.parentId, action.anchorId, action.position);

    case "setOwners":
      return mapArea(project, action.id, a => withOwnership(a, { memberIds: action.memberIds }));
    case "startHandover":
      return mapArea(project, action.id, a => {
        const toIds = receiversAmong(a, action.toIds);
        return toIds.length > 0 ? withOwnership(a, { memberIds: ownersOf(a), handoverTo: toIds }) : a;
      });
    case "completeHandover":
      return mapArea(project, action.id, a =>
        a.ownership?.handoverTo ? withOwnership(a, { memberIds: a.ownership.handoverTo }) : a,
      );
    case "cancelHandover":
      return mapArea(project, action.id, a => withOwnership(a, { memberIds: ownersOf(a) }));
    case "assignAll":
      return assignAll(project, action.categoryId, action.memberIds);
  }
}
