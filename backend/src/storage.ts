import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname } from "node:path";
import type { StorageConfig } from "./config.ts";

/** Holds the project as one opaque text. The backend does not know the data model. */
export interface ProjectStorage {
  /** The stored text, or null if nothing is stored yet. */
  read(): Promise<string | null>;
  /** Replaces the stored text. */
  write(text: string): Promise<void>;
}

export async function createStorage(config: StorageConfig): Promise<ProjectStorage> {
  switch (config.kind) {
    case "gcs":
      return createGcsStorage(config.bucket, config.object);
    case "file":
      return createFileStorage(config.path);
  }
}

/**
 * One object in a Cloud Storage bucket. Backups are the bucket's business: with object versioning
 * and a lifecycle rule, every write keeps the previous version for a limited time.
 */
export async function createGcsStorage(bucket: string, object: string): Promise<ProjectStorage> {
  const { Storage } = await import("@google-cloud/storage");
  const file = new Storage().bucket(bucket).file(object);

  return {
    async read() {
      try {
        const [content] = await file.download();
        return content.toString("utf8");
      } catch (error) {
        if (isCode(error, 404)) return null;
        throw error;
      }
    },
    async write(text) {
      await file.save(text, { contentType: "application/json", resumable: false });
    },
  };
}

/** One local file, for development. Writes go to a temporary file first, so readers never see half a file. */
export function createFileStorage(path: string): ProjectStorage {
  return {
    async read() {
      try {
        return await readFile(path, "utf8");
      } catch (error) {
        if (isCode(error, "ENOENT")) return null;
        throw error;
      }
    },
    async write(text) {
      await mkdir(dirname(path), { recursive: true });
      const temporary = `${path}.${randomUUID()}.tmp`;
      await writeFile(temporary, text, "utf8");
      await rename(temporary, path);
    },
  };
}

function isCode(error: unknown, code: string | number): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === code;
}
