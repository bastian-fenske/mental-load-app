import { useState } from "react";

export interface CollapsedCategories {
  collapsed: Set<string>;
  toggle: (id: string) => void;
  expand: (...ids: string[]) => void;
}

/** Which categories of the tree are collapsed. All categories start expanded. */
export function useCollapsedCategories(): CollapsedCategories {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const toggle = (id: string): void => setCollapsed(prev => withToggled(prev, id));
  const expand = (...ids: string[]): void => setCollapsed(prev => without(prev, ids));
  return { collapsed, toggle, expand };
}

function withToggled(set: Set<string>, id: string): Set<string> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/** Returns the same set if none of the ids is in it, so React skips the update. */
function without(set: Set<string>, ids: string[]): Set<string> {
  if (!ids.some(id => set.has(id))) return set;
  const next = new Set(set);
  ids.forEach(id => next.delete(id));
  return next;
}
