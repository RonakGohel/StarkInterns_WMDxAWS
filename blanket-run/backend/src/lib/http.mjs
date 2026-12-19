// Tiny response/parsing helpers shared across handlers so every endpoint
// returns the same shape (API Gateway HTTP API v2 payload format).

const CORS_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export function ok(body, statusCode = 200) {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(body),
  };
}

export function err(statusCode, message, extra = {}) {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify({ error: message, ...extra }),
  };
}

export function parseBody(event) {
  if (!event.body) return {};
  try {
    return JSON.parse(event.isBase64Encoded
      ? Buffer.from(event.body, "base64").toString("utf-8")
      : event.body);
  } catch {
    throw Object.assign(new Error("Invalid JSON body"), { httpStatus: 400 });
  }
}

export function requireFields(obj, fields) {
  const missing = fields.filter((f) => obj[f] === undefined || obj[f] === null || obj[f] === "");
  if (missing.length) {
    throw Object.assign(new Error(`Missing required field(s): ${missing.join(", ")}`), {
      httpStatus: 400,
    });
  }
}

// Wrap a handler so a thrown error becomes a JSON error response instead of
// a raw Lambda 500 with no body. Attach `.httpStatus` to an error to control
// the status code (defaults to 500).
export function withErrorHandling(fn) {
  return async (event, context) => {
    try {
      return await fn(event, context);
    } catch (e) {
      console.error(e);
      const status = e.httpStatus ?? 500;
      return err(status, e.message ?? "Internal error");
    }
  };
}
