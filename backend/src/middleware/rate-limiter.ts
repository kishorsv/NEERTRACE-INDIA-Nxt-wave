import { Request, Response, NextFunction } from 'express';

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

export interface RateLimiterOptions {
  windowMs: number;
  max: number;
  message?: string;
  keyGenerator?: (req: Request) => string;
}

export function createRateLimiter(options: RateLimiterOptions) {
  const {
    windowMs,
    max,
    message = 'Too many requests from this client. Please slow down and try again later.',
    keyGenerator = (req: Request) => {
      const forwarded = req.headers['x-forwarded-for'];
      const ip = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket.remoteAddress) || 'unknown';
      const sessionId = (req.headers['x-session-id'] as string) || '';
      return `${ip}:${sessionId}`;
    }
  } = options;

  const hits = new Map<string, RateLimitRecord>();

  // Cleanup expired keys every 60 seconds to avoid memory accumulation
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of hits.entries()) {
      if (now > record.resetAt) {
        hits.delete(key);
      }
    }
  }, 60000).unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    // Skip rate limiting in unit test runner
    if (process.env.NODE_ENV === 'test' && !req.headers['x-test-ratelimit']) {
      return next();
    }

    const key = keyGenerator(req);
    const now = Date.now();
    let record = hits.get(key);

    if (!record || now > record.resetAt) {
      record = { count: 1, resetAt: now + windowMs };
      hits.set(key, record);
    } else {
      record.count += 1;
    }

    const remaining = Math.max(0, max - record.count);
    const resetSeconds = Math.ceil((record.resetAt - now) / 1000);

    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', resetSeconds);

    if (record.count > max) {
      res.setHeader('Retry-After', resetSeconds);
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message,
          retryAfterSeconds: resetSeconds
        }
      });
      return;
    }

    next();
  };
}

// Pre-configured rate limiters
export const standardRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 180,
  message: 'General API request limit reached. Please wait before retrying.'
});

export const authRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: 'Too many authentication attempts. Please wait 1 minute before retrying.'
});

export const reportWriteRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Reporting rate limit reached. Multi-signal processing active.'
});

export const aiAssistantRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 40,
  message: 'AI Assistant query limit reached for this session. Please try again in a few moments.'
});
