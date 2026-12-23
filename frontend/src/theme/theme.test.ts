import { describe, expect, it } from "vitest";
import { parseThemeId, THEMES } from "./theme";

describe("parseThemeId", () => {
  it("accepts every known theme", () => {
    for (const { id } of THEMES) expect(parseThemeId(id)).toBe(id);
  });

  it("falls back to system for missing or unknown values", () => {
    expect(parseThemeId(null)).toBe("system");
    expect(parseThemeId("neon")).toBe("system");
  });
});
