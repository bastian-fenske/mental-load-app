export type StorageConfig =
  | { kind: "gcs"; bucket: string; object: string }
  | { kind: "file"; path: string };

export interface Config {
  port: number;
  storage: StorageConfig;
  /** Directory with the built frontend, or null to serve only the API. */
  staticDir: string | null;
  /** If set, every request needs this password (HTTP Basic auth, any user name). */
  password: string | null;
}

/**
 * Reads the configuration from environment variables:
 *   PORT            listen port, default 8080 (also what Cloud Run provides)
 *   PROJECT_BUCKET  Cloud Storage bucket; if unset, a local file is used instead
 *   PROJECT_OBJECT  object name inside the bucket, default project.json
 *   DATA_FILE       local file used without a bucket, default data/project.json
 *   STATIC_DIR      directory with the built frontend, default: not served
 *   APP_PASSWORD    optional password for the whole app
 */
export function loadConfig(env: NodeJS.ProcessEnv): Config {
  return {
    port: parsePort(env.PORT),
    storage: loadStorageConfig(env),
    staticDir: valueOrNull(env.STATIC_DIR),
    password: valueOrNull(env.APP_PASSWORD),
  };
}

function loadStorageConfig(env: NodeJS.ProcessEnv): StorageConfig {
  const bucket = valueOrNull(env.PROJECT_BUCKET);
  if (bucket) return { kind: "gcs", bucket, object: valueOrNull(env.PROJECT_OBJECT) ?? "project.json" };
  return { kind: "file", path: valueOrNull(env.DATA_FILE) ?? "data/project.json" };
}

function parsePort(value: string | undefined): number {
  if (!value) return 8080;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error(`Invalid PORT: ${value}`);
  return port;
}

function valueOrNull(value: string | undefined): string | null {
  return value && value.trim() !== "" ? value : null;
}
