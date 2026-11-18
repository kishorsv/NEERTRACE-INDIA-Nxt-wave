import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../storage';
import { authenticate, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { WaterPoint, calculateReliabilityScore, findNearbyAlternatives } from '@neertrace/shared';

const router = Router();

// GET /api/v1/water-points
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, ward, search } = req.query;
    const db = await getDatabase();
    const points = await db.getWaterPoints({
      status: status ? String(status) : undefined,
      ward: ward ? parseInt(String(ward), 10) : undefined,
      search: search ? String(search) : undefined
    });

    res.json({ success: true, count: points.length, data: points });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/water-points/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const point = await db.getWaterPointById(req.params.id);
    if (!point) {
      res.status(404).json({ success: false, error: 'Water point not found.' });
      return;
    }

    res.json({ success: true, data: point });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/water-points/:id/alternatives
router.get('/:id/alternatives', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const current = await db.getWaterPointById(req.params.id);
    if (!current) {
      res.status(404).json({ success: false, error: 'Target water point not found.' });
      return;
    }

    const all = await db.getWaterPoints();
    const alternatives = findNearbyAlternatives(
      current.location.latitude,
      current.location.longitude,
      all,
      current.id,
      3
    );

    res.json({
      success: true,
      currentPoint: current.name,
      count: alternatives.length,
      data: alternatives
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/water-points/:id/reliability
router.get('/:id/reliability', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const point = await db.getWaterPointById(req.params.id);
    if (!point) {
      res.status(404).json({ success: false, error: 'Water point not found.' });
      return;
    }

    let activeIncident = null;
    if (point.activeIncidentId) {
      activeIncident = await db.getIncidentById(point.activeIncidentId);
    }

    const verifications = await db.getVerifications(point.id);
    const breakdown = calculateReliabilityScore(point, activeIncident, verifications);

    res.json({
      success: true,
      waterPointId: point.id,
      waterPointName: point.name,
      data: breakdown
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/water-points (Restricted: OPERATIONS_MANAGER, SUPER_ADMIN)
router.post('/', authenticate, requireRole(['OPERATIONS_MANAGER', 'SUPER_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, category, location, schedule, sensorInstalled = false } = req.body;

    if (!name || !location?.latitude || !location?.longitude) {
      res.status(400).json({ success: false, error: 'Name, latitude, and longitude are required.' });
      return;
    }

    const db = await getDatabase();
    const id = `wp-mys-${uuidv4().slice(0, 6)}`;
    const wardNum = location.wardNumber || 1;
    const uniqueCode = `MYS-W${String(wardNum).padStart(2, '0')}-${id.slice(0, 6).toUpperCase()}`;

    const newPoint: WaterPoint = {
      id,
      uniqueCode,
      name,
      category: category || 'STANDPOST_TAP',
      location: {
        latitude: parseFloat(location.latitude),
        longitude: parseFloat(location.longitude),
        address: location.address || '',
        wardNumber: wardNum,
        wardName: location.wardName || `Ward ${wardNum}`
      },
      schedule: schedule || { is24x7: true },
      status: 'OPERATIONAL',
      verificationStatus: 'PENDING',
      reliabilityScore: 70, // Baseline for freshly created point
      confidenceLevel: 'MEDIUM',
      lastVerifiedTime: null,
      sensorInstalled: Boolean(sensorInstalled),
      activeIncidentId: null,
      evidenceCount: 0,
      createdBy: req.user!.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const saved = await db.saveWaterPoint(newPoint);

    // Audit log
    await db.saveAuditLog({
      id: `aud-${uuidv4().slice(0, 8)}`,
      actorId: req.user!.id,
      actorName: req.user!.name,
      actorRole: req.user!.role,
      action: 'CREATE_WATER_POINT',
      targetType: 'WATER_POINT',
      targetId: saved.id,
      details: { name: saved.name, uniqueCode: saved.uniqueCode },
      timestamp: new Date().toISOString()
    });

    res.status(201).json({ success: true, data: saved });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/v1/water-points/:id
router.patch('/:id', authenticate, requireRole(['OPERATIONS_MANAGER', 'SUPER_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDatabase();
    const updated = await db.updateWaterPoint(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ success: false, error: 'Water point not found.' });
      return;
    }

    await db.saveAuditLog({
      id: `aud-${uuidv4().slice(0, 8)}`,
      actorId: req.user!.id,
      actorName: req.user!.name,
      actorRole: req.user!.role,
      action: 'UPDATE_WATER_POINT',
      targetType: 'WATER_POINT',
      targetId: updated.id,
      details: req.body,
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/v1/water-points/:id (Restricted: SUPER_ADMIN)
router.delete('/:id', authenticate, requireRole(['SUPER_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDatabase();
    const success = await db.deleteWaterPoint(req.params.id);
    if (!success) {
      res.status(404).json({ success: false, error: 'Water point not found.' });
      return;
    }

    await db.saveAuditLog({
      id: `aud-${uuidv4().slice(0, 8)}`,
      actorId: req.user!.id,
      actorName: req.user!.name,
      actorRole: req.user!.role,
      action: 'DELETE_WATER_POINT',
      targetType: 'WATER_POINT',
      targetId: req.params.id,
      details: {},
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, message: 'Water point removed successfully.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
