import {Project} from "./project";
import {collectAreas, TreeNode} from "./tree";
import {Area} from "./area";

export interface Ownership {
    memberIds: string[];
    handoverTo?: string[];
}

export interface Share {
  /** A member id, or "none" for areas without an owner. */
  key: string;
  weight: number;
}

export interface Handover {
  area: Area;
  /** Names of the categories on the way to the area. */
  path: string[];
  /** Current owners, empty if the area has none. */
  fromIds: string[];
  toIds: string[];
}

/** Every area with a handover in progress, in tree order. */
export function handoversOf(nodes: TreeNode[]): Handover[] {
  return collectAreas(nodes).flatMap(({ area, path }) => {
    const toIds = area.ownership?.handoverTo;
    return toIds && toIds.length > 0 ? [{ area, path, fromIds: ownersOf(area), toIds }] : [];
  });
}

/** Weight per member (shared areas split evenly), plus "none" for areas without owner. */
export function distributionOf(project: Project, nodes: TreeNode[]): Share[] {
  const weights = new Map<string, number>([...project.members.map((m): [string, number] => [m.id, 0]), ["none", 0]]);
  const add = (key: string, weight: number): void => {
    weights.set(key, (weights.get(key) ?? 0) + weight);
  };
  for (const { area } of collectAreas(nodes)) {
    const owners = ownersOf(area);
    if (owners.length === 0) add("none", area.weight);
    else owners.forEach(id => add(id, area.weight / owners.length));
  }
  return [...weights].map(([key, weight]) => ({ key, weight }));
}

export function ownersOf(area: Area): string[] {
  return area.ownership?.memberIds ?? [];
}
