import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export interface ExtendedRequest extends Request {
  id?: string;
  startTime?: number;
}

/**
 * Production Security & Request Tracing Middleware
 */
export function securityHeaders(req: ExtendedRequest, res: Response, next: NextFunction): void {
  // 1. Assign unique Request ID for end-to-end tracing
  const reqId = (req.headers['x-request-id'] as string) || `req_${uuidv4().slice(0, 12)}`;
  req.id = reqId;
  req.startTime = Date.now();
  res.setHeader('X-Request-Id', reqId);

  // 2. Security Headers (equivalent to Helmet standard suite)
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-Download-Options', 'noopen');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');

  // Disable powered-by header to prevent server fingerprinting
  res.removeHeader('X-Powered-By');

  next();
}
