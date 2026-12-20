import { createServer as createHttpServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { challenge, isAuthorized } from "./auth.ts";
import { serveStatic } from "./staticFiles.ts";
import type { ProjectStorage } from "./storage.ts";

export interface ServerOptions {
  storage: ProjectStorage;
  /** Directory with the built frontend, or null to serve only the API. */
  staticDir: string | null;
  /** If set, every request needs this password. */
  password: string | null;
}

export const MAX_BODY_BYTES = 1024 * 1024;

/**
 * GET /api   the stored project text, 204 if nothing is stored yet
 * PUT /api   replaces the stored project text (must be valid JSON, at most 1 MiB), answers 204
 * anything else is served from the frontend directory, if there is one
 */
export function createServer(options: ServerOptions): Server {
  return createHttpServer((request, response) => {
    handleRequest(request, response, options).catch(error => {
      console.error(error);
      if (!response.headersSent) sendStatus(response, 500, "Internal server error");
      else response.destroy();
    });
  });
}

async function handleRequest(request: IncomingMessage, response: ServerResponse, options: ServerOptions): Promise<void> {
  if (options.password !== null && !isAuthorized(request, options.password)) return challenge(response);

  const path = pathnameOf(request);
  if (path === "/api" || path === "/api/") return handleApi(request, response, options.storage);
  if (options.staticDir !== null) return serveStatic(request, response, options.staticDir, path);
  sendStatus(response, 404, "Not found");
}

async function handleApi(request: IncomingMessage, response: ServerResponse, storage: ProjectStorage): Promise<void> {
  switch (request.method) {
    case "GET":
      return sendProject(response, await storage.read());
    case "PUT":
      return storeProject(request, response, storage);
    default:
      response.setHeader("Allow", "GET, PUT");
      return sendStatus(response, 405, "Method not allowed");
  }
}

function sendProject(response: ServerResponse, text: string | null): void {
  if (text === null) return sendStatus(response, 204);
  response.writeHead(200, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(text);
}

async function storeProject(request: IncomingMessage, response: ServerResponse, storage: ProjectStorage): Promise<void> {
  const body = await readBody(request);
  if (body === null) return sendTooLarge(response);
  if (!isJson(body)) return sendStatus(response, 400, "Body is not valid JSON");

  await storage.write(body);
  sendStatus(response, 204);
}

/** The request body as text, or null if it exceeds MAX_BODY_BYTES. */
async function readBody(request: IncomingMessage): Promise<string | null> {
  if (Number(request.headers["content-length"] ?? 0) > MAX_BODY_BYTES) return null;

  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function isJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

/** The path of the request URL, without query. Parsed by hand: "//host/x" must not be read as a host. */
function pathnameOf(request: IncomingMessage): string {
  const [path = "/"] = (request.url ?? "/").split(/[?#]/, 1);
  return path.startsWith("/") ? path : `/${path}`;
}

function sendTooLarge(response: ServerResponse): void {
  response.setHeader("Connection", "close");
  sendStatus(response, 413, "Project is larger than 1 MiB");
}

function sendStatus(response: ServerResponse, status: number, message?: string): void {
  if (message === undefined) {
    response.writeHead(status).end();
    return;
  }
  response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" }).end(`${message}\n`);
}
