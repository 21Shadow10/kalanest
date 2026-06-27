type RateLimitConfig = {
  windowMs: number;
  maxRequests: number;
};

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const store = new Map<string, RateLimitEntry>();

function getClientIp(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }

  return headers.get("x-real-ip")?.trim() || "unknown";
}

export function applyRateLimit(
  headers: Headers,
  keyPrefix: string,
  config: RateLimitConfig,
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const ip = getClientIp(headers);
  const key = `${keyPrefix}:${ip}`;
  const now = Date.now();
  const current = store.get(key);

  if (!current || now >= current.resetAt) {
    const next: RateLimitEntry = {
      count: 1,
      resetAt: now + config.windowMs,
    };

    store.set(key, next);

    return {
      allowed: true,
      remaining: Math.max(config.maxRequests - 1, 0),
      retryAfterSeconds: Math.ceil(config.windowMs / 1000),
    };
  }

  current.count += 1;
  store.set(key, current);

  const allowed = current.count <= config.maxRequests;
  const remaining = Math.max(config.maxRequests - current.count, 0);
  const retryAfterSeconds = Math.max(Math.ceil((current.resetAt - now) / 1000), 1);

  return {
    allowed,
    remaining,
    retryAfterSeconds,
  };
}
