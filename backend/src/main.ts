import { loadConfig, type Config } from "./config.ts";
import { createServer } from "./server.ts";
import { createStorage } from "./storage.ts";

/**
 * Entry point: a small HTTP server with two endpoints (GET and PUT /api) that stores the project
 * as an opaque JSON text, and optionally serves the built frontend.
 */

main().catch(error => {
  console.error(error);
  process.exit(1);
});

async function main(): Promise<void> {
  const config = loadConfig(process.env);
  const storage = await createStorage(config.storage);
  const server = createServer({ storage, staticDir: config.staticDir, password: config.password });

  server.listen(config.port, () => console.log(describe(config)));
  process.on("SIGTERM", () => server.close());
}

function describe(config: Config): string {
  const where = config.storage.kind === "gcs" ? `bucket ${config.storage.bucket}` : `file ${config.storage.path}`;
  const frontend = config.staticDir ? `serving ${config.staticDir}` : "API only";
  const access = config.password ? "password protected" : "no password";
  return `Listening on port ${config.port}, storing in ${where}, ${frontend}, ${access}`;
}
