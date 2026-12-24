import {Area} from "./area";


export type TreeNode = Category | Area;
export interface Category {
  id: string;
  name: string;
  children: TreeNode[];
}

export function isCategory(node: TreeNode): node is Category {
  return "children" in node;
}

export function isArea(node: TreeNode): node is Area {
  return !isCategory(node);
}

export function categoriesOf(nodes: TreeNode[]): Category[] {
  return nodes.filter(isCategory);
}

/** The nodes from the top level down to the node with the given id, or null if it does not exist. */
export function nodesOnPath(nodes: TreeNode[], id: string): TreeNode[] | null {
  for (const node of nodes) {
    if (node.id === id) return [node];
    if (isCategory(node)) {
      const rest = nodesOnPath(node.children, id);
      if (rest) return [node, ...rest];
    }
  }
  return null;
}

export function findNode(nodes: TreeNode[], id: string): TreeNode | null {
  const path = nodesOnPath(nodes, id);
  return path ? (path[path.length - 1] ?? null) : null;
}

/** Is descendantId somewhere below the category ancestorId? */
export function isInside(nodes: TreeNode[], ancestorId: string, descendantId: string): boolean {
  const ancestor = findNode(nodes, ancestorId);
  return !!ancestor && isCategory(ancestor) && !!findNode(ancestor.children, descendantId);
}

/** Every area below the given nodes, with the names of the categories on its way. */
export function collectAreas(nodes: TreeNode[], prefix: string[] = []): Array<{ area: Area; path: string[] }> {
  return nodes.flatMap(node =>
    isCategory(node) ? collectAreas(node.children, [...prefix, node.name]) : [{ area: node, path: prefix }],
  );
}

export function updateNode(nodes: TreeNode[], id: string, fn: (node: TreeNode) => TreeNode): TreeNode[] {
  return nodes.map(node => {
    if (node.id === id) return fn(node);
    return isCategory(node) ? { ...node, children: updateNode(node.children, id, fn) } : node;
  });
}

export function removeNode(nodes: TreeNode[], id: string): TreeNode[] {
  return nodes
    .filter(node => node.id !== id)
    .map(node => (isCategory(node) ? { ...node, children: removeNode(node.children, id) } : node));
}

/** Applies fn to every area below the given nodes. */
export function mapAreas(nodes: TreeNode[], fn: (area: Area) => Area): TreeNode[] {
  return nodes.map(node => (isCategory(node) ? { ...node, children: mapAreas(node.children, fn) } : fn(node)));
}

/** Inserts node before or after the anchor, or at the end if there is no anchor. */
export function insertAmong(list: TreeNode[], node: TreeNode, anchorId: string | null, position: "before" | "after"): TreeNode[] {
  const index = anchorId ? list.findIndex(n => n.id === anchorId) : -1;
  if (index === -1) return [...list, node];
  const at = position === "after" ? index + 1 : index;
  return [...list.slice(0, at), node, ...list.slice(at)];
}

/** The weight of an area, or the summed weight of everything below a category. */
export function weightOf(node: TreeNode): number {
  return isCategory(node) ? weightOfList(node.children) : node.weight;
}

export function weightOfList(nodes: TreeNode[]): number {
  return nodes.reduce((sum, node) => sum + weightOf(node), 0);
}

/** The share (0 to 1) of a node's weight in the given total, 0 if the total is 0. */
export function shareOf(node: TreeNode, total: number): number {
  return total === 0 ? 0 : weightOf(node) / total;
}
