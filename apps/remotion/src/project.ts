import activeProject from "./generated/active-project.json";
import type { ProjectFile } from "./types";

export const project = activeProject as unknown as ProjectFile;
