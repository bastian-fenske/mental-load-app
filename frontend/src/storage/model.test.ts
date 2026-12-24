import {describe, expect, it} from "vitest";
import {createSampleProject} from "./sample";
import {parseProjectData, ProjectData, ProjectFormatError, serializeProject} from "./projectSchema";
import {Category, collectAreas, findNode, isCategory, shareOf, weightOf, weightOfList} from "../domain/tree";
import {moveNode, moveOwner, Project, removeMember} from "../domain/project";
import {Area} from "../domain/area";
import {distributionOf, handoversOf} from "../domain/ownership";
import {projectReducer} from "../state/projectReducer";

const sample = (): ProjectData => createSampleProject();
const category = (project: Project, name: string): Category => {
  const found = collectAll(project).find(n => n.name === name);
  if (!found || !isCategory(found)) throw new Error(`No category ${name}`);
  return found;
};
const area = (project: Project, name: string): Area => {
  const found = collectAreas(project.children).find(e => e.area.name === name);
  if (!found) throw new Error(`No area ${name}`);
  return found.area;
};
const collectAll = (project: Project) => {
  const out: Array<Category | Area> = [];
  const walk = (nodes: Project["children"]): void => nodes.forEach(n => { out.push(n); if (isCategory(n)) walk(n.children); });
  walk(project.children);
  return out;
};

describe("schema", () => {
  it("accepts the sample project and survives a JSON round trip", () => {
    const project = sample();
    expect(parseProjectData(JSON.parse(serializeProject(project)))).toEqual(project);
  });

  it("writes the version as first key", () => {
    expect(Object.keys(JSON.parse(serializeProject(sample())))[0]).toBe("version");
  });

  it("rejects a wrong version", () => {
    expect(() => parseProjectData({ ...sample(), version: "9.9.9" })).toThrow(ProjectFormatError);
  });

  it("rejects a category with a weight", () => {
    const project = sample();
    const broken = { ...project, children: [{ ...project.children[0], weight: 3 }] };
    expect(() => parseProjectData(broken)).toThrow(ProjectFormatError);
  });

  it("rejects an area with children", () => {
    const project = sample();
    const first = collectAreas(project.children)[0]!.area;
    expect(() => parseProjectData({ ...project, children: [{ ...first, children: [] }] })).toThrow(ProjectFormatError);
  });

  it("rejects ids that are not UUIDs", () => {
    const project = sample();
    expect(() => parseProjectData({ ...project, members: [{ id: "1", name: "A" }] })).toThrow(ProjectFormatError);
  });

  it("rejects duplicate ids", () => {
    const project = sample();
    const dup = { ...project, members: [project.members[0], project.members[0]] };
    expect(() => parseProjectData(dup)).toThrow(/Duplicate id/);
  });

  it("rejects ownership of unknown members", () => {
    const project = sample();
    const ghost = "00000000-0000-4000-8000-000000000000";
    const children = [{ id: "11111111-1111-4111-8111-111111111111", name: "A", weight: 1, outcome: "", notes: "", ownership: { memberIds: [ghost] } }];
    expect(() => parseProjectData({ ...project, children })).toThrow(/Unknown member/);
  });
});

describe("moveNode", () => {
  it("moves an area into another category", () => {
    const project = sample();
    const moved = moveNode(project, area(project, "Kochen").id, category(project, "Garten").id, null, "after");
    expect(category(moved, "Garten").children.map(n => n.name)).toContain("Kochen");
    expect(category(moved, "Essen").children.map(n => n.name)).not.toContain("Kochen");
  });

  it("orders before and after an anchor", () => {
    const project = sample();
    const essen = category(project, "Essen");
    const [vorraete, , kochen] = essen.children;
    const moved = moveNode(project, kochen!.id, essen.id, vorraete!.id, "before");
    expect(category(moved, "Essen").children.map(n => n.name)).toEqual(["Kochen", "Vorräte", "Wochenplanung"]);
  });

  it("moves a category to the top level", () => {
    const project = sample();
    const moved = moveNode(project, category(project, "Lernen").id, null, null, "after");
    expect(moved.children.at(-1)?.name).toBe("Lernen");
  });

  it("does not move a category into itself or its own subtree", () => {
    const project = sample();
    const kinder = category(project, "Kinder und Lernen");
    expect(moveNode(project, kinder.id, kinder.id, null, "after")).toBe(project);
    expect(moveNode(project, kinder.id, category(project, "Lernen").id, null, "after")).toBe(project);
  });

  it("does not use an area as target", () => {
    const project = sample();
    expect(moveNode(project, category(project, "Garten").id, area(project, "Kochen").id, null, "after")).toBe(project);
  });

  it("does not mutate its input", () => {
    const project = sample();
    const before = JSON.stringify(project);
    moveNode(project, area(project, "Kochen").id, category(project, "Garten").id, null, "after");
    expect(JSON.stringify(project)).toBe(before);
  });
});

describe("weights and ownership", () => {
  it("sums weights below a category", () => {
    const project = sample();
    expect(weightOf(category(project, "Essen"))).toBe(9);
    expect(weightOfList(project.children)).toBe(collectAreas(project.children).reduce((s, e) => s + e.area.weight, 0));
  });

  it("splits shared areas evenly and counts ownerless ones as none", () => {
    const project = sample();
    const [mia, jonas] = project.members;
    const shared = { ...project, children: [{ id: "11111111-1111-4111-8111-111111111111", name: "A", weight: 4, outcome: "", notes: "", ownership: { memberIds: [mia!.id, jonas!.id] } },
      { id: "22222222-2222-4222-8222-222222222222", name: "B", weight: 1, outcome: "", notes: "" }] };
    const result = Object.fromEntries(distributionOf(shared, shared.children).map(s => [s.key, s.weight]));
    expect(result).toEqual({ [mia!.id]: 2, [jonas!.id]: 2, none: 1 });
  });

  it("removes a member everywhere", () => {
    const project = sample();
    const mia = project.members[0]!;
    const without = removeMember(project, mia.id);
    expect(parseProjectData(without).members.map(m => m.name)).toEqual(["Jonas"]);
    expect(findNode(without.children, area(project, "Vorräte").id)).not.toHaveProperty("ownership");
    // A handover that targets nobody else is kept: Jonas still receives the area.
    expect(findNode(without.children, area(project, "Wäsche").id)).toMatchObject({ ownership: { memberIds: [], handoverTo: [project.members[1]!.id] } });
  });

  it("lists areas with a handover in progress", () => {
    const project = sample();
    const [mia, jonas] = project.members;
    const handovers = handoversOf(project.children);
    expect(handovers.map(h => h.area.name)).toEqual(["Wäsche"]);
    expect(handovers[0]).toMatchObject({ fromIds: [mia!.id], toIds: [jonas!.id] });
    expect(handoversOf(removeMember(project, jonas!.id).children)).toEqual([]);
  });

  it("counts the weight of a handover on the receiver", () => {
    const project = sample();
    const [mia, jonas] = project.members;
    const laundry = area(project, "Wäsche");
    const result = Object.fromEntries(distributionOf(project, [laundry]).map(s => [s.key, s.weight]));
    expect(result).toEqual({ [mia!.id]: 0, [jonas!.id]: laundry.weight, none: 0 });
  });

  it("does not hand an area over to somebody who already holds it", () => {
    const project = sample();
    const [mia, jonas] = project.members;
    const id = area(project, "Vorräte").id;
    const owned = projectReducer(project, { type: "setOwners", id, memberIds: [mia!.id] });
    expect(projectReducer(owned, { type: "startHandover", id, toIds: [mia!.id] })).toEqual(owned);
    const started = projectReducer(owned, { type: "startHandover", id, toIds: [mia!.id, jonas!.id] });
    expect(findNode(started.children, id)).toMatchObject({ ownership: { memberIds: [mia!.id], handoverTo: [jonas!.id] } });
  });

  it("moves an owner between columns", () => {
    expect(moveOwner(["a"], "a", "b")).toEqual(["b"]);
    expect(moveOwner(["a"], "a", "none")).toEqual([]);
    expect(moveOwner([], "none", "b")).toEqual(["b"]);
    expect(moveOwner(["a", "b"], "a", "b")).toEqual(["b"]);
  });
});

describe("mixed levels", () => {
  it("moves an area in front of a sub category", () => {
    const project = sample();
    const parent = category(project, "Kinder und Lernen");
    const sub = category(project, "Lernen");
    const moved = moveNode(project, area(project, "Kleidung der Kinder").id, parent.id, sub.id, "before");
    expect(category(moved, "Kinder und Lernen").children.map(n => n.name))
      .toEqual(["Kleidung der Kinder", "Lernen", "Freundschaften und Einladungen"]);
  });

  it("computes the share of a node within its category", () => {
    const project = sample();
    const parent = category(project, "Kinder und Lernen");
    expect(shareOf(category(project, "Lernen"), weightOf(parent))).toBeCloseTo(5 / 9);
    expect(shareOf(parent, 0)).toBe(0);
  });
});
