/**
 * Recursively strip MongoDB operator keys (`$...` or keys containing `.`)
 * from plain objects/arrays to prevent NoSQL operator injection.
 */
function stripUnsafeKeys(value) {
    if (Array.isArray(value)) {
        for (let i = 0; i < value.length; i += 1) {
            value[i] = stripUnsafeKeys(value[i]);
        }
        return value;
    }

    if (value && typeof value === "object") {
        for (const key of Object.keys(value)) {
            if (key.startsWith("$") || key.includes(".")) {
                delete value[key];
            } else {
                value[key] = stripUnsafeKeys(value[key]);
            }
        }
    }
    return value;
}

/**
 * Express 5-safe NoSQL injection sanitizer (mutates objects in-place without
 * reassigning read-only `req.query` getter).
 */
export function sanitizeRequest(req, _res, next) {
    if (req.body && typeof req.body === "object") {
        stripUnsafeKeys(req.body);
    }
    if (req.params && typeof req.params === "object") {
        stripUnsafeKeys(req.params);
    }
    if (req.query && typeof req.query === "object") {
        stripUnsafeKeys(req.query);
    }
    next();
}

/**
 * Lightweight fixed-window in-memory rate limiter per client IP.
 */
export function createRateLimiter({ windowMs, max, message }) {
    const hits = new Map();

    // Periodically prune expired IP buckets so memory stays bounded.
    const cleanupTimer = setInterval(() => {
        const now = Date.now();
        for (const [ip, entry] of hits.entries()) {
            if (entry.resetAt <= now) {
                hits.delete(ip);
            }
        }
    }, Math.max(windowMs, 60_000));
    if (typeof cleanupTimer.unref === "function") {
        cleanupTimer.unref();
    }

    return (req, res, next) => {
        const ip = req.ip || req.socket?.remoteAddress || "unknown";
        const now = Date.now();
        const existing = hits.get(ip);

        if (!existing || existing.resetAt <= now) {
            hits.set(ip, { count: 1, resetAt: now + windowMs });
            return next();
        }

        existing.count += 1;
        if (existing.count > max) {
            const retryAfterSec = Math.ceil((existing.resetAt - now) / 1000);
            res.setHeader("Retry-After", String(Math.max(1, retryAfterSec)));
            return res.status(429).json({
                message: message || "Too many requests. Please try again shortly."
            });
        }

        return next();
    };
}
