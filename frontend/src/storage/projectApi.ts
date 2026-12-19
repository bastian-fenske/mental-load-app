import { parseProjectData, ProjectFormatError, serializeProject } from "./projectSchema";
import type { Project } from "../domain/project";

/**
 * The two endpoints of the API:
 * GET returns the stored project text (204 if none), PUT replaces it.
 * The backend does not know the data model, validation happens here.
 */

const ENDPOINT = "api";

/** The stored project, or null if nothing is stored yet. Throws ProjectFormatError for invalid data, Error if the server fails. */
export async function loadProject(): Promise<Project | null> {
  const response = await fetch(ENDPOINT, { headers: { Accept: "application/json" } });
  if (response.status === 204) return null;
  if (!response.ok) throw new Error(`Server answered ${response.status} while loading`);
  return parseProjectData(await parseJson(await response.text()));
}

export async function saveProject(project: Project): Promise<void> {
  const response = await fetch(ENDPOINT, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: serializeProject(project),
  });
  if (!response.ok) throw new Error(`Server answered ${response.status} while saving`);
}

async function parseJson(text: string): Promise<unknown> {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Server did not answer with JSON");
  }
}

export { ProjectFormatError };
