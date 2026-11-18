import { Router, Request, Response } from 'express';
import { getDatabase } from '../storage';
import { MYSURU_PILOT_CONFIG } from '@neertrace/shared';

const router = Router();

// GET /api/v1/analytics/overview
router.get('/overview', async (_req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const metrics = await db.getDashboardMetrics();
    res.json({ success: true, data: metrics });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/analytics/ward-breakdown
router.get('/ward-breakdown', async (_req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const points = await db.getWaterPoints();
    const incidents = await db.getIncidents();

    const wardStats = MYSURU_PILOT_CONFIG.wards.map(ward => {
      const wardPoints = points.filter(p => p.location.wardNumber === ward.number);
      const operational = wardPoints.filter(p => p.status === 'OPERATIONAL').length;
      const issues = wardPoints.filter(p => p.status === 'DEGRADED' || p.status === 'UNAVAILABLE' || p.status === 'MAINTENANCE').length;
      const avgScore =
        wardPoints.length > 0
          ? Math.round(wardPoints.reduce((acc, p) => acc + (p.reliabilityScore || 0), 0) / wardPoints.length)
          : 0;

      const wardIncidents = incidents.filter(i => i.waterPointLocation.wardNumber === ward.number);

      return {
        wardNumber: ward.number,
        wardName: ward.name,
        totalPoints: wardPoints.length,
        operationalCount: operational,
        issuesCount: issues,
        averageReliability: avgScore,
        totalIncidentsReported: wardIncidents.length
      };
    });

    res.json({ success: true, count: wardStats.length, data: wardStats });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/analytics/failure-frequency
router.get('/failure-frequency', async (_req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const incidents = await db.getIncidents();

    const categoryCounts: Record<string, number> = {};
    for (const inc of incidents) {
      categoryCounts[inc.category] = (categoryCounts[inc.category] || 0) + 1;
    }

    const formatted = Object.entries(categoryCounts).map(([cat, count]) => ({
      category: cat,
      label: cat.replace(/_/g, ' '),
      count
    }));

    res.json({ success: true, data: formatted });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/analytics/export/csv
router.get('/export/csv', async (_req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const points = await db.getWaterPoints();

    const headers = [
      'ID',
      'Code',
      'Name',
      'Ward',
      'Category',
      'Status',
      'ReliabilityScore',
      'Confidence',
      'LastVerified',
      'Latitude',
      'Longitude'
    ].join(',');

    const rows = points.map(p =>
      [
        p.id,
        p.uniqueCode,
        `"${p.name.replace(/"/g, '""')}"`,
        p.location.wardNumber || '',
        p.category,
        p.status,
        p.reliabilityScore,
        p.confidenceLevel,
        p.lastVerifiedTime || 'NEVER',
        p.location.latitude,
        p.location.longitude
      ].join(',')
    );

    const csvContent = [headers, ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="neertrace-water-points-mysuru.csv"');
    res.status(200).send(csvContent);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
