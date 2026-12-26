const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
};

export function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, { ...JSON_HEADERS, ...extraHeaders });
  res.end(JSON.stringify(payload));
}

export function methodNotAllowed(res, allowed) {
  res.setHeader("Allow", allowed.join(", "));
  sendJson(res, 405, { error: "Method not allowed" });
}

export async function readJson(req, maxBytes = 32_768) {
  const contentType = String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    const error = new Error("Content-Type must be application/json");
    error.statusCode = 415;
    throw error;
  }

  if (req.body !== undefined) {
    const parsedBody = req.body;
    const serialized = typeof parsedBody === "string"
      ? parsedBody
      : JSON.stringify(parsedBody);
    if (Buffer.byteLength(serialized || "", "utf8") > maxBytes) {
      const error = new Error("Request body too large");
      error.statusCode = 413;
      throw error;
    }
    if (typeof parsedBody === "string") {
      try { return JSON.parse(parsedBody); }
      catch {
        const error = new Error("Invalid JSON body");
        error.statusCode = 400;
        throw error;
      }
    }
    if (parsedBody && typeof parsedBody === "object" && !Buffer.isBuffer(parsedBody)) {
      return parsedBody;
    }
    if (Buffer.isBuffer(parsedBody)) {
      try { return JSON.parse(parsedBody.toString("utf8")); }
      catch {
        const error = new Error("Invalid JSON body");
        error.statusCode = 400;
        throw error;
      }
    }
  }

  const chunks = [];
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      const error = new Error("Request body too large");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  if (size === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("Invalid JSON body");
    error.statusCode = 400;
    throw error;
  }
}

export function assertSameOrigin(req) {
  const expected = process.env.SITE_ORIGIN;
  const origin = req.headers.origin;

  if (!expected || !origin || origin !== expected) {
    const error = new Error("Request origin is not allowed");
    error.statusCode = 403;
    throw error;
  }
}

export function getClientAddress(req) {
  // Vercel supplies x-forwarded-for. Use only the first address and hash it
  // before it is passed to the rate limiter; never log the raw address.
  return String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "unknown")
    .split(",").at(-1)
    .trim()
    .slice(0, 64);
}
