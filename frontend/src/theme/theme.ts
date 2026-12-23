import { useState } from "react";

/** The color theme is a preference of this browser, not part of the project data. */

export const THEMES = [
  { id: "system", label: "System" },
  { id: "light", label: "Hell" },
  { id: "dark", label: "Dunkel" },
  { id: "sand", label: "Sand" },
  { id: "forest", label: "Wald" },
  { id: "ocean", label: "Ozean" },
  { id: "contrast", label: "Kontrast" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

const STORAGE_KEY = "mental-load-app.theme";

/** The selected theme and a setter that applies and remembers it. */
export function useTheme(): [ThemeId, (theme: ThemeId) => void] {
  const [theme, setTheme] = useState<ThemeId>(loadTheme);
  const selectTheme = (next: ThemeId): void => {
    setTheme(next);
    applyTheme(next);
    storeTheme(next);
  };
  return [theme, selectTheme];
}

/** Applies the remembered theme, to be called before the first render. */
export function applyStoredTheme(): void {
  applyTheme(loadTheme());
}

/** Maps any stored or selected value to a known theme, falling back to "system". */
export function parseThemeId(value: string | null): ThemeId {
  return THEMES.find(t => t.id === value)?.id ?? "system";
}

function applyTheme(theme: ThemeId): void {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

// Storage can be unavailable, for example when the browser blocks site data.
function loadTheme(): ThemeId {
  try {
    return parseThemeId(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return "system";
  }
}

function storeTheme(theme: ThemeId): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // The theme then lasts until the page is reloaded.
  }
}
