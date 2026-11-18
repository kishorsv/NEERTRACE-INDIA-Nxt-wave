# NEERTRACE INDIA — Testing Specification & Results

---

## 1. Test Suite Overview

NEERTRACE INDIA maintains a multi-tier automated test suite built with **Vitest**:
- **Unit Tests:** Math and logic of NRIE Haversine calculations, duplicate cool-down suppression, confidence calculations, time decay, and restoration proof validation.
- **End-to-End Pilot Simulation:** The complete 13-step demonstration scenario in Saraswathipuram, Mysuru persisting data to the real database.
- **REST API & Security Integration Tests:** Verifies HTTP response codes, input validation, geofence rejection, and RBAC privilege enforcement.

---

## 2. Test Execution

Run the complete test suite across all workspace packages:
```bash
pnpm test
```

### Verified Test Results:
```
 RUN  v1.6.1 C:/Users/kisho/OneDrive/Desktop/flodes/backend

 ✓ ../tests/nrie-engine.test.ts (8 tests)
   ✓ calculates accurate Haversine distance in meters
   ✓ rejects reports submitted beyond maximum allowed geotag distance
   ✓ accepts on-site report and grants photographic evidence boost
   ✓ detects duplicate report from same reporter within cool-down window
   ✓ calculates transparent Water Reliability Score with reasons
   ✓ reduces score and confidence for unverified or stale data
   ✓ enforces Restoration Proof criteria (requires 2 independent confirmations)
   ✓ recommends nearby operational alternatives sorted by proximity

 ✓ ../tests/end-to-end-pilot-flow.test.ts (1 test)
   ✓ executes full 13-step civic infrastructure reliability lifecycle

 ✓ ../tests/api-integration.test.ts (8 tests)
   ✓ GET /api/v1/health returns HEALTHY status
   ✓ GET /api/v1/water-points returns mapped water points in Mysuru
   ✓ Enforces RBAC: Citizen cannot create new water points (Forbidden 403)
   ✓ Allows Admin to create new water points (Authorized 201)
   ✓ Validates citizen report geotag distance (rejects report 10km away)
   ✓ Accepts valid geotagged report from Citizen
   ✓ GET /api/v1/analytics/overview returns real database metrics
   ✓ GET /api/v1/system/audit-logs requires Admin/Ops role (401/403/200)

 Test Files  3 passed (3)
      Tests  17 passed (17)
   Duration  1.32s
```

---

## 3. End-to-End Pilot Scenario (Section 12 Compliance)

The automated test `tests/end-to-end-pilot-flow.test.ts` executes and verifies:
1. Citizen selects mapped public water point in Saraswathipuram (`wp-mys-002`).
2. Citizen submits geotagged `NO_WATER` report.
3. Backend validates coordinate distance ($< 50\text{m}$) and initializes incident as `SUSPECTED`.
4. Second independent citizen submits corroborating report within spatial window.
5. NRIE transitions incident to `CORROBORATED` and reduces reliability score.
6. Authorized administrator verifies incident, transitioning status to `VERIFIED` and water point to `UNAVAILABLE`.
7. Operations manager dispatches field technician (`ramesh.field@neertrace.gov.in`).
8. Technician marks work order `COMPLETED`.
9. System generates `RestorationProof` request in `PENDING_EVIDENCE` state.
10. Two independent field observers confirm physical water flow.
11. NRIE Restoration Proof Engine marks status `RESTORED_VERIFIED`.
12. Water point status returns to `OPERATIONAL` and reliability score restores to $94/100$.
13. Immutable audit logs recorded for every step.
