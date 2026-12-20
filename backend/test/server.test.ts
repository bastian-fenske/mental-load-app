import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_BODY_BYTES, createServer } from "../src/server.ts";
import { createFileStorage } from "../src/storage.ts";

let directory: string;
let closeServer: (() => Promise<void>) | undefined;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "mental-load-backend-"));
});

afterEach(async () => {
  await closeServer?.();
  closeServer = undefined;
  await rm(directory, { recursive: true, force: true });
});

describe("api", () => {
  it("answers 204 while nothing is stored", async () => {
    const origin = await start();
    const response = await fetch(`${origin}/api`);
    expect(response.status).toBe(204);
  });

  it("returns exactly the text that was stored", async () => {
    const origin = await start();
    const text = '{"version":"0.1.0",  "name":"Ünïcode"}';

    const put = await fetch(`${origin}/api`, { method: "PUT", body: text });
    const get = await fetch(`${origin}/api`);

    expect(put.status).toBe(204);
    expect(get.status).toBe(200);
    expect(get.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(await get.text()).toBe(text);
  });

  it("replaces the previous text", async () => {
    const origin = await start();
    await fetch(`${origin}/api`, { method: "PUT", body: '{"a":1}' });
    await fetch(`${origin}/api`, { method: "PUT", body: '{"a":2}' });
    expect(await (await fetch(`${origin}/api`)).text()).toBe('{"a":2}');
  });

  it("rejects a body that is not JSON and keeps the old text", async () => {
    const origin = await start();
    await fetch(`${origin}/api`, { method: "PUT", body: '{"a":1}' });

    const response = await fetch(`${origin}/api`, { method: "PUT", body: "{not json" });

    expect(response.status).toBe(400);
    expect(await (await fetch(`${origin}/api`)).text()).toBe('{"a":1}');
  });

  it("rejects a body over the size limit", async () => {
    const origin = await start();
    const body = JSON.stringify({ padding: "x".repeat(MAX_BODY_BYTES) });
    const response = await fetch(`${origin}/api`, { method: "PUT", body });
    expect(response.status).toBe(413);
  });

  it("allows only GET and PUT", async () => {
    const origin = await start();
    const response = await fetch(`${origin}/api`, { method: "DELETE" });
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("GET, PUT");
  });

  it("answers 404 for other paths when no frontend is configured", async () => {
    const origin = await start();
    expect((await fetch(`${origin}/`)).status).toBe(404);
  });
});

describe("password", () => {
  it("asks for credentials when a password is set", async () => {
    const origin = await start({ password: "secret" });
    const response = await fetch(`${origin}/api`);
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toContain("Basic");
  });

  it("accepts the password with any user name and rejects others", async () => {
    const origin = await start({ password: "secret: with colon" });
    const basic = (credentials: string) => ({ Authorization: `Basic ${Buffer.from(credentials).toString("base64")}` });

    expect((await fetch(`${origin}/api`, { headers: basic("anyone:secret: with colon") })).status).toBe(204);
    expect((await fetch(`${origin}/api`, { headers: basic(":secret: with colon") })).status).toBe(204);
    expect((await fetch(`${origin}/api`, { headers: basic("anyone:wrong") })).status).toBe(401);
    expect((await fetch(`${origin}/api`, { headers: { Authorization: "Bearer secret" } })).status).toBe(401);
  });
});

describe("frontend files", () => {
  beforeEach(async () => {
    await mkdir(join(directory, "public", "assets"), { recursive: true });
    await writeFile(join(directory, "public", "index.html"), "<!doctype html><title>app</title>");
    await writeFile(join(directory, "public", "assets", "app-1a2b3c.js"), "console.log(1)");
    await writeFile(join(directory, "secret.txt"), "outside of the public directory");
  });

  it("serves index.html at the root", async () => {
    const origin = await start({ staticDir: join(directory, "public") });
    const response = await fetch(`${origin}/`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(response.headers.get("cache-control")).toBe("no-cache");
    expect(await response.text()).toContain("<title>app</title>");
  });

  it("caches hashed assets for a long time", async () => {
    const origin = await start({ staticDir: join(directory, "public") });
    const response = await fetch(`${origin}/assets/app-1a2b3c.js`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/javascript; charset=utf-8");
    expect(response.headers.get("cache-control")).toContain("immutable");
  });

  it("does not leave the public directory", async () => {
    const origin = await start({ staticDir: join(directory, "public") });
    for (const path of ["/../secret.txt", "/%2e%2e/secret.txt", "/assets/..%2f..%2fsecret.txt", "/%00", "/%zz"]) {
      const response = await fetch(`${origin}${path}`);
      expect(response.status, path).toBe(404);
    }
  });

  it("answers 404 for a missing file or a directory", async () => {
    const origin = await start({ staticDir: join(directory, "public") });
    expect((await fetch(`${origin}/missing.js`)).status).toBe(404);
    expect((await fetch(`${origin}/assets`)).status).toBe(404);
  });

  it("logs no error when clients close the connection right after the response", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const origin = await start({ staticDir: join(directory, "public") });

    for (let i = 0; i < 20; i++) await (await fetch(`${origin}/`, { headers: { Connection: "close" } })).text();
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it("still serves the API next to the frontend", async () => {
    const origin = await start({ staticDir: join(directory, "public") });
    expect((await fetch(`${origin}/api`)).status).toBe(204);
  });
});

async function start(options: { password?: string; staticDir?: string } = {}): Promise<string> {
  const server = createServer({
    storage: createFileStorage(join(directory, "data", "project.json")),
    staticDir: options.staticDir ?? null,
    password: options.password ?? null,
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  closeServer = () => new Promise<void>(resolve => {
    server.closeAllConnections();
    server.close(() => resolve());
  });
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}
