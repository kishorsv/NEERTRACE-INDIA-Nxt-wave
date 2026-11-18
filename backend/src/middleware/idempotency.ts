import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

interface IdempotentEntry {
  statusCode: number;
  body: any;
  headers: Record<string, string>;
  createdAt: number;
  inFlight: boolean;
}

const idempotencyStore = new Map<string, IdempotentEntry>();

// Expire idempotency records after 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of idempotencyStore.entries()) {
    if (now - entry.createdAt > 300000) {
      idempotencyStore.delete(key);
    }
  }
}, 60000).unref();

export function idempotency(windowMs: number = 60000) {
  return (req: Request, res: Response, next: NextFunction): void => {
    // Only apply to write methods (POST, PUT, PATCH)
    if (req.method === 'GET' || req.method === 'OPTIONS' || req.method === 'HEAD') {
      return next();
    }

    let key = req.headers['x-idempotency-key'] as string;
    if (!key) {
      // Auto-generate fingerprint from body + user + path if client did not supply header
      const payload = JSON.stringify(req.body || {});
      const user = (req as any).user?.id || req.headers['x-session-id'] || req.socket.remoteAddress || 'guest';
      key = crypto.createHash('sha256').update(`${req.path}:::${user}:::${payload}`).digest('hex');
    }

    const now = Date.now();
    const existing = idempotencyStore.get(key);

    if (existing && now - existing.createdAt < windowMs) {
      if (existing.inFlight) {
        res.status(409).json({
          success: false,
          error: {
            code: 'CONCURRENT_REQUEST',
            message: 'An identical operation is currently being processed. Please do not submit duplicate requests.'
          }
        });
        return;
      }

      // Return cached response
      res.setHeader('X-Idempotent-Replay', 'true');
      res.status(existing.statusCode).json(existing.body);
      return;
    }

    // Mark as in-flight
    idempotencyStore.set(key, {
      statusCode: 200,
      body: null,
      headers: {},
      createdAt: now,
      inFlight: true
    });

    // Intercept res.json to capture response
    const originalJson = res.json.bind(res);
    res.json = (body: any) => {
      idempotencyStore.set(key, {
        statusCode: res.statusCode,
        body,
        headers: {},
        createdAt: Date.now(),
        inFlight: false
      });
      return originalJson(body);
    };

    next();
  };
}
