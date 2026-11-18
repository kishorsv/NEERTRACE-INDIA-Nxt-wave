import { Router, Request, Response } from 'express';
import { getDatabase } from '../storage';
import { authenticate, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { osmService } from '../services/osm-service';

const router = Router();

// GET /api/v1/health
router.get('/health', async (_req: Request, res: Response) => {
  res.json({
    status: 'HEALTHY',
    service: 'NEERTRACE INDIA API',
    pilot: 'Mysuru, Karnataka, India',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// GET /api/v1/system/data-sources
router.get('/data-sources', async (_req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const sources = await db.getDataSources();
    res.json({ success: true, count: sources.length, data: sources });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/system/sync-osm (Restricted: OPERATIONS_MANAGER, SUPER_ADMIN)
router.post(
  '/sync-osm',
  authenticate,
  requireRole(['OPERATIONS_MANAGER', 'SUPER_ADMIN']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const candidates = await osmService.discoverWaterPoints();
      const db = await getDatabase();

      await db.updateDataSource('src-osm', {
        lastSyncedAt: new Date().toISOString(),
        recordCount: candidates.length,
        status: 'HEALTHY'
      });

      await db.saveAuditLog({
        id: `aud-sync-${Date.now()}`,
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: 'OSM_GEOSPATIAL_DISCOVERY_SYNC',
        targetType: 'SYSTEM',
        targetId: 'src-osm',
        details: { candidatesDiscovered: candidates.length },
        timestamp: new Date().toISOString()
      });

      res.json({
        success: true,
        message: `Discovered ${candidates.length} public water point candidates in Mysuru pilot area.`,
        data: candidates
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

// GET /api/v1/system/audit-logs (Restricted: OPERATIONS_MANAGER, SUPER_ADMIN)
router.get(
  '/audit-logs',
  authenticate,
  requireRole(['OPERATIONS_MANAGER', 'SUPER_ADMIN']),
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const db = await getDatabase();
      const logs = await db.getAuditLogs(100);
      res.json({ success: true, count: logs.length, data: logs });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

// GET /api/v1/system/users (Restricted: SUPER_ADMIN)
router.get(
  '/users',
  authenticate,
  requireRole(['SUPER_ADMIN']),
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const db = await getDatabase();
      const users = await db.getUsers();
      res.json({ success: true, count: users.length, data: users });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

export default router;
