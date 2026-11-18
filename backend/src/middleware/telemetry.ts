import { Request, Response, NextFunction } from 'express';
import os from 'os';

interface LatencyRecord {
  durationMs: number;
  statusCode: number;
  timestamp: number;
}

class TelemetryCollector {
  private latencies: LatencyRecord[] = [];
  private totalRequests = 0;
  private totalErrors = 0;
  private activeRequests = 0;
  private startTime = Date.now();
  private maxStoredRecords = 1000;

  public onRequestStart(): void {
    this.totalRequests++;
    this.activeRequests++;
  }

  public onRequestEnd(durationMs: number, statusCode: number): void {
    this.activeRequests = Math.max(0, this.activeRequests - 1);
    if (statusCode >= 400) {
      this.totalErrors++;
    }

    this.latencies.push({
      durationMs,
      statusCode,
      timestamp: Date.now()
    });

    if (this.latencies.length > this.maxStoredRecords) {
      this.latencies.shift();
    }
  }

  public getSnapshot() {
    const sorted = [...this.latencies.map(l => l.durationMs)].sort((a, b) => a - b);
    const count = sorted.length;

    const p50 = count > 0 ? sorted[Math.floor(count * 0.5)] : 0;
    const p95 = count > 0 ? sorted[Math.floor(count * 0.95)] : 0;
    const p99 = count > 0 ? sorted[Math.floor(count * 0.99)] : 0;
    const avg = count > 0 ? Math.round(sorted.reduce((a, b) => a + b, 0) / count) : 0;

    const mem = process.memoryUsage();
    const uptimeSeconds = Math.floor((Date.now() - this.startTime) / 1000);

    return {
      status: 'HEALTHY',
      uptimeSeconds,
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        cpus: os.cpus().length,
        freeMemoryMb: Math.round(os.freemem() / (1024 * 1024)),
        totalMemoryMb: Math.round(os.totalmem() / (1024 * 1024))
      },
      processMemory: {
        heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
        heapTotalMb: Math.round(mem.heapTotal / (1024 * 1024)),
        rssMb: Math.round(mem.rss / (1024 * 1024))
      },
      traffic: {
        totalRequests: this.totalRequests,
        totalErrors: this.totalErrors,
        activeRequests: this.activeRequests,
        errorRatePercent: this.totalRequests > 0 ? Number(((this.totalErrors / this.totalRequests) * 100).toFixed(2)) : 0
      },
      latencyMs: {
        sampleSize: count,
        avg,
        p50,
        p95,
        p99
      },
      timestamp: new Date().toISOString()
    };
  }
}

export const telemetry = new TelemetryCollector();

export function telemetryMiddleware(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  telemetry.onRequestStart();

  res.on('finish', () => {
    const duration = Date.now() - start;
    telemetry.onRequestEnd(duration, res.statusCode);
  });

  next();
}
