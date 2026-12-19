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
