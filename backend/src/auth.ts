import { createHash, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

/**
 * Optional protection for the whole app: one shared password via HTTP Basic auth, the user name is
 * ignored. The browser asks once and sends the credentials with every later request, including the
 * frontend's own calls to the API.
 */

export function isAuthorized(request: IncomingMessage, password: string): boolean {
  const [scheme, encoded] = (request.headers.authorization ?? "").split(" ");
  if (scheme?.toLowerCase() !== "basic" || !encoded) return false;
  return sameText(passwordOf(encoded), password);
}

export function challenge(response: ServerResponse): void {
  response
    .writeHead(401, {
      "WWW-Authenticate": 'Basic realm="Mental Load App", charset="UTF-8"',
      "Content-Type": "text/plain; charset=utf-8",
    })
    .end("Password required\n");
}

/** The part after the first colon of base64 encoded "user:password". */
function passwordOf(encoded: string): string {
  const credentials = Buffer.from(encoded, "base64").toString("utf8");
  const separator = credentials.indexOf(":");
  return separator < 0 ? "" : credentials.slice(separator + 1);
}

/** Compares hashes, so that neither content nor length of the expected text leaks through timing. */
function sameText(a: string, b: string): boolean {
  return timingSafeEqual(sha256(a), sha256(b));
}

function sha256(text: string): Buffer {
  return createHash("sha256").update(text).digest();
}
