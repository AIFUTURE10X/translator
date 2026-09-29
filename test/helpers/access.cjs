const crypto = require("node:crypto");
const { EventEmitter } = require("node:events");

// Access cookie format (T02): tl_access=<expiresUnixSec>.<base64url(HMAC-SHA256(secret, expiresUnixSec))>
function signAccessCookie(secret, ttlSec) {
  const expires = Math.floor(Date.now() / 1000) + ttlSec;
  const sig = crypto.createHmac("sha256", secret).update(String(expires)).digest("base64url");
  return `${expires}.${sig}`;
}

// Adds a valid access cookie (signed with process.env.ACCESS_COOKIE_SECRET) and a client IP to a handler request.
function withAccess(req, { ip = "203.0.113.7", ttlSec = 3600, cookie } = {}) {
  const value = cookie ?? signAccessCookie(process.env.ACCESS_COOKIE_SECRET, ttlSec);
  return {
    ...req,
    headers: { ...(req.headers || {}), cookie: `theme=dark; tl_access=${value}`, "x-forwarded-for": `${ip}, 10.0.0.1` },
  };
}

// A Vercel-like response double: status().json(), setHeader/getHeader (case-insensitive), write/end, 'close' events.
function mockResponse() {
  return Object.assign(new EventEmitter(), {
    statusCode: 200, headers: {}, chunks: [], headersSent: false, writableEnded: false,
    status(code) { this.statusCode = code; return this; },
    setHeader(name, value) { this.headers[String(name).toLowerCase()] = value; return this; },
    getHeader(name) { return this.headers[String(name).toLowerCase()]; },
    write(chunk) { this.headersSent = true; this.chunks.push(String(chunk)); return true; },
    end(chunk) { if (chunk) this.write(chunk); this.writableEnded = true; return this; },
    json(data) { this.jsonBody = data; this.end(); },
  });
}

module.exports = { signAccessCookie, withAccess, mockResponse };
