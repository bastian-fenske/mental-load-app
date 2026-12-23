import { parseThemeId, THEMES, useTheme } from "../../theme/theme";

export function ThemeSelector() {
  const [theme, selectTheme] = useTheme();
  return (
    <select className="theme-select" aria-label="Farbschema" title="Farbschema" value={theme}
      onChange={e => selectTheme(parseThemeId(e.target.value))}>
      {THEMES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
    </select>
  );
}
