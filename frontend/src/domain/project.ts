import {findNode, insertAmong, isCategory, isInside, mapAreas, removeNode, TreeNode, updateNode} from "./tree";
import {Member} from "./member";
import {Area, withOwnership} from "./area";

export interface Project {
  members: Member[];
  children: TreeNode[];
}

/** Adds a node at the end of the category parentId (null = top level). */
export function addNode(project: Project, parentId: string | null, node: TreeNode): Project {
  if (parentId === null) return { ...project, children: [...project.children, node] };
  return mapNode(project, parentId, n => (isCategory(n) ? { ...n, children: [...n.children, node] } : n));
}

/**
 * Moves a node into the category parentId (null = top level).
 * With an anchor it lands before or after the anchor, otherwise at the end.
 * A category cannot move into itself or into its own subtree.
 */
export function moveNode(
  project: Project,
  id: string,
  parentId: string | null,
  anchorId: string | null,
  position: "before" | "after",
): Project {
  const node = findNode(project.children, id);
  if (!node || id === anchorId) return project;
  if (parentId !== null) {
    const parent = findNode(project.children, parentId);
    if (!parent || !isCategory(parent)) return project;
    if (isCategory(node) && (parentId === id || isInside(project.children, id, parentId))) return project;
  }
  const without = removeNode(project.children, id);
  const children =
    parentId === null
      ? insertAmong(without, node, anchorId, position)
      : updateNode(without, parentId, p =>
          isCategory(p) ? { ...p, children: insertAmong(p.children, node, anchorId, position) } : p,
        );
  return { ...project, children };
}

export function mapNode(project: Project, id: string, fn: (node: TreeNode) => TreeNode): Project {
  return { ...project, children: updateNode(project.children, id, fn) };
}

export function mapArea(project: Project, id: string, fn: (area: Area) => Area): Project {
  return mapNode(project, id, n => (isCategory(n) ? n : fn(n)));
}

/** Gives every area below the category (null = everything) the same owners. */
export function assignAll(project: Project, categoryId: string | null, memberIds: string[]): Project {
  const assign = (area: Area): Area => withOwnership(area, { memberIds });
  if (categoryId === null) return { ...project, children: mapAreas(project.children, assign) };
  return mapNode(project, categoryId, n => (isCategory(n) ? { ...n, children: mapAreas(n.children, assign) } : n));
}

/** Removes a member and every reference to them. */
export function removeMember(project: Project, memberId: string): Project {
  const children = mapAreas(project.children, area => {
    if (!area.ownership) return area;
    const memberIds = area.ownership.memberIds.filter(id => id !== memberId);
    const handoverTo = area.ownership.handoverTo?.filter(id => id !== memberId);
    return withOwnership(area, handoverTo && handoverTo.length > 0 ? { memberIds, handoverTo } : { memberIds });
  });
  return { ...project, members: project.members.filter(m => m.id !== memberId), children };
}


/** The owner list after a card moved from one column to another ("none" = no owner). */
export function moveOwner(ownerIds: string[], fromKey: string, toKey: string): string[] {
  if (fromKey === toKey) return ownerIds;
  const without = ownerIds.filter(id => id !== fromKey);
  if (toKey === "none") return without;
  return without.includes(toKey) ? without : [...without, toKey];
}

export function memberName(project: Project, id: string): string {
  return project.members.find(m => m.id === id)?.name ?? "?";
}

export function namesOf(project: Project, ids: string[]): string {
  return ids.map(id => memberName(project, id)).join(", ");
}
