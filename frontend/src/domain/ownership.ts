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

/** Weight per member (split evenly between several), plus "none" for areas nobody carries. */
export function distributionOf(project: Project, nodes: TreeNode[]): Share[] {
  const weights = new Map<string, number>([...project.members.map((m): [string, number] => [m.id, 0]), ["none", 0]]);
  const add = (key: string, weight: number): void => {
    weights.set(key, (weights.get(key) ?? 0) + weight);
  };
  for (const { area } of collectAreas(nodes)) {
    const bearers = bearersOf(area);
    if (bearers.length === 0) add("none", area.weight);
    else bearers.forEach(id => add(id, area.weight / bearers.length));
  }
  return [...weights].map(([key, weight]) => ({ key, weight }));
}

/** Members whose account the weight counts on: the receivers during a handover, otherwise the owners. */
export function bearersOf(area: Area): string[] {
  const receivers = area.ownership?.handoverTo;
  return receivers && receivers.length > 0 ? receivers : ownersOf(area);
}

/** The members who can receive an area in a handover: only those who do not hold it yet. */
export function receiversAmong(area: Area, memberIds: string[]): string[] {
  const owners = ownersOf(area);
  return memberIds.filter(id => !owners.includes(id));
}

export function ownersOf(area: Area): string[] {
  return area.ownership?.memberIds ?? [];
}
