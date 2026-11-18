import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import { app } from '../backend/src/server';
import { getDatabase } from '../backend/src/storage';

describe('NEERTRACE REST API & Security Integration Tests', () => {
  let server: http.Server;
  const baseUrl = 'http://localhost:5055';
  let citizenToken: string;
  let adminToken: string;
  let testPointId: string;

  beforeAll(async () => {
    const db = await getDatabase();

    await new Promise<void>((resolve, reject) => {
      server = app.listen(5055, '127.0.0.1', () => resolve());
      server.on('error', reject);
    });

    // Login Citizen
    const citRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ananya.citizen@gmail.com', password: 'Citizen@123' })
    });
    const citJson = await citRes.json() as any;
    citizenToken = citJson.data.token;

    // Login Admin
    const adminRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@neertrace.gov.in', password: 'Admin@123' })
    });
    const adminJson = await adminRes.json() as any;
    adminToken = adminJson.data.token;

    // Create an isolated fresh test water point so duplicate checks never collide across test runs
    const testPoint = await db.saveWaterPoint({
      id: `wp-test-int-${Date.now()}`,
      uniqueCode: `MYS-TEST-${Date.now().toString().slice(-4)}`,
      name: 'Integration Test Standpost',
      category: 'STANDPOST_TAP',
      location: {
        latitude: 12.3080,
        longitude: 76.6520,
        wardNumber: 6
      },
      schedule: { is24x7: true },
      status: 'OPERATIONAL',
      verificationStatus: 'VERIFIED',
      reliabilityScore: 85,
      confidenceLevel: 'HIGH',
      lastVerifiedTime: new Date().toISOString(),
      sensorInstalled: false,
      activeIncidentId: null,
      evidenceCount: 0,
      createdBy: 'usr-admin-01',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    testPointId = testPoint.id;
  });

  afterAll(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('GET /api/v1/health returns HEALTHY status', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    expect(res.status).toBe(200);
    const json = await res.json() as any;
    expect(json.status).toBe('HEALTHY');
    expect(json.pilot).toContain('Mysuru');
  });

  it('GET /api/v1/water-points returns mapped water points in Mysuru', async () => {
    const res = await fetch(`${baseUrl}/api/v1/water-points`);
    expect(res.status).toBe(200);
    const json = await res.json() as any;
    expect(json.success).toBe(true);
    expect(json.data.length).toBeGreaterThanOrEqual(10);
  });

  it('Enforces RBAC: Citizen cannot create new water points (Forbidden 403)', async () => {
    const res = await fetch(`${baseUrl}/api/v1/water-points`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${citizenToken}`
      },
      body: JSON.stringify({
        name: 'Unauthorized Point',
        location: { latitude: 12.30, longitude: 76.65 }
      })
    });
    expect(res.status).toBe(403);
    const json = await res.json() as any;
    expect(json.success).toBe(false);
  });

  it('Allows Admin to create new water points (Authorized 201)', async () => {
    const res = await fetch(`${baseUrl}/api/v1/water-points`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        name: 'Kukkarahalli Lake North Standpost',
        category: 'STANDPOST_TAP',
        location: {
          latitude: 12.3120,
          longitude: 76.6310,
          address: 'Kukkarahalli Lake North Trail, Ward 2',
          wardNumber: 2
        }
      })
    });
    expect(res.status).toBe(201);
    const json = await res.json() as any;
    expect(json.success).toBe(true);
    expect(json.data.name).toBe('Kukkarahalli Lake North Standpost');
  });

  it('Validates citizen report geotag distance (rejects report 10km away)', async () => {
    const res = await fetch(`${baseUrl}/api/v1/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${citizenToken}`
      },
      body: JSON.stringify({
        waterPointId: testPointId,
        category: 'NO_WATER',
        description: 'Testing bogus location',
        latitude: 12.4500, // 10km away
        longitude: 76.6552
      })
    });
    expect(res.status).toBe(400);
    const json = await res.json() as any;
    expect(json.success).toBe(false);
    expect(json.error).toContain('exceeds allowed limit');
  });

  it('Accepts valid geotagged report from Citizen on isolated point', async () => {
    const res = await fetch(`${baseUrl}/api/v1/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${citizenToken}`
      },
      body: JSON.stringify({
        waterPointId: testPointId,
        category: 'LOW_FLOW',
        description: 'Low water flow observed during morning hours',
        latitude: 12.3081,
        longitude: 76.6521
      })
    });
    expect(res.status).toBe(201);
    const json = await res.json() as any;
    expect(json.success).toBe(true);
    expect(json.data.report.confidenceScore).toBeGreaterThanOrEqual(70);
  });

  it('GET /api/v1/analytics/overview returns real database metrics', async () => {
    const res = await fetch(`${baseUrl}/api/v1/analytics/overview`);
    expect(res.status).toBe(200);
    const json = await res.json() as any;
    expect(json.data.totalWaterPoints).toBeGreaterThanOrEqual(10);
    expect(json.data.systemReliabilityIndex).toBeGreaterThan(0);
  });

  it('GET /api/v1/system/audit-logs requires Admin/Ops role', async () => {
    // Without token: 401
    const unauth = await fetch(`${baseUrl}/api/v1/system/audit-logs`);
    expect(unauth.status).toBe(401);

    // With Citizen token: 403
    const forbidden = await fetch(`${baseUrl}/api/v1/system/audit-logs`, {
      headers: { 'Authorization': `Bearer ${citizenToken}` }
    });
    expect(forbidden.status).toBe(403);

    // With Admin token: 200
    const success = await fetch(`${baseUrl}/api/v1/system/audit-logs`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    expect(success.status).toBe(200);
    const json = await success.json() as any;
    expect(json.data.length).toBeGreaterThan(0);
  });
});
