import {FORMAT_VERSION, parseProjectData, serializeProject} from "./projectSchema";
import {Project} from "../domain/project";

/** Export to and import from a JSON file on the user's computer. */

export function downloadProject(project: Project): void {
  const projectData = { ...project, version: FORMAT_VERSION };
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([serializeProject(projectData)], { type: "application/json" }));
  link.download = "mental-load-karte.json";
  link.click();
  URL.revokeObjectURL(link.href);
}

/** Reads and validates a project file. Throws ProjectFormatError or SyntaxError. */
export async function readProjectFile(file: File): Promise<Project> {
  return parseProjectData(JSON.parse(await file.text()));
}
