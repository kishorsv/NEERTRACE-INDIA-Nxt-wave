# NEERTRACE INDIA — REST API Specification (v1)

Base URL: `/api/v1`

---

## 1. Authentication Endpoints

### `POST /api/v1/auth/register`
Creates a new citizen or field worker account.
- **Request Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "Password123",
    "name": "Aarav Sharma",
    "role": "CITIZEN",
    "phoneNumber": "+91 98800 11223"
  }
  ```
- **Response (201):**
  ```json
  {
    "success": true,
    "data": {
      "user": { "id": "usr-123", "email": "user@example.com", "role": "CITIZEN" },
      "token": "eyJhbGciOi..."
    }
  }
  ```

### `POST /api/v1/auth/login`
Authenticates user and returns JWT bearer token.
- **Request Body:** `{ "email": "admin@neertrace.gov.in", "password": "Admin@123" }`
- **Response (200):** `{ "success": true, "data": { "user": {...}, "token": "..." } }`

---

## 2. Water Points Endpoints

### `GET /api/v1/water-points`
Query registered water points with optional filters.
- **Query Parameters:**
  - `status`: `OPERATIONAL` | `DEGRADED` | `UNAVAILABLE` | `MAINTENANCE`
  - `ward`: number (1–15)
  - `search`: string (matches name, code, or address)
- **Response (200):** `{ "success": true, "count": 10, "data": [...] }`

### `GET /api/v1/water-points/:id/alternatives`
Calculates nearest operational verified alternative water points.
- **Response (200):**
  ```json
  {
    "success": true,
    "currentPoint": "Devaraja Market Tap",
    "count": 2,
    "data": [
      {
        "waterPoint": { "id": "wp-mys-001", "name": "Mysore Palace North Gate Kiosk", ... },
        "distanceMeters": 420,
        "estimatedWalkingMinutes": 6
      }
    ]
  }
  ```

### `GET /api/v1/water-points/:id/reliability`
Returns transparent breakdown of scoring factors and rationale.
- **Response (200):**
  ```json
  {
    "success": true,
    "data": {
      "score": 88,
      "confidenceLevel": "HIGH",
      "confidenceScore": 85,
      "recentObservationsScore": 15,
      "incidentPenalty": 0,
      "timeDecayPenalty": 0,
      "reasons": ["Recent field inspection within 24 hours (+15 pts)."]
    }
  }
  ```

---

## 3. Citizen Reporting Endpoints

### `POST /api/v1/reports`
Submits geotagged failure report. Enforces distance threshold ($\le 500\text{m}$) and duplicate cool-down window.
- **Headers:** `Authorization: Bearer <token>`
- **Request Body:**
  ```json
  {
    "waterPointId": "wp-mys-004",
    "category": "NO_WATER",
    "description": "Dry line observed since 07:00",
    "latitude": 12.3115,
    "longitude": 76.6510,
    "photoUrl": "https://s3.amazonaws.com/..."
  }
  ```
- **Response (201):**
  ```json
  {
    "success": true,
    "message": "CORROBORATION ACHIEVED: Second independent citizen report verified anomaly.",
    "data": { "report": {...}, "incident": {...} }
  }
  ```

---

## 4. Maintenance & Restoration Endpoints

### `PATCH /api/v1/maintenance/:id/progress`
Updates work order status. Marking `COMPLETED` automatically creates a `RestorationProof` request.
- **Headers:** `Authorization: Bearer <token>` (Role: `FIELD_WORKER`)
- **Request Body:** `{ "status": "COMPLETED", "notes": "Replaced valve core", "partsReplaced": ["Brass Valve"] }`

### `POST /api/v1/restoration/:id/observe`
Submits independent observation confirming physical water flow.
- **Request Body:**
  ```json
  {
    "isWaterFlowing": true,
    "pressureSufficient": true,
    "latitude": 12.3360,
    "longitude": 76.6530,
    "notes": "Verified water flowing at 8.2 L/min"
  }
  ```
- **Response (200):**
  ```json
  {
    "success": true,
    "isResolved": true,
    "message": "Verified restored: 2 independent observations confirmed operational water flow.",
    "data": { "status": "RESTORED_VERIFIED", ... }
  }
  ```

### `POST /api/v1/restoration/:id/override`
Administrator manual override with mandatory documented reason and audit record.
- **Headers:** `Authorization: Bearer <token>` (Role: `OPERATIONS_MANAGER` | `SUPER_ADMIN`)
- **Request Body:** `{ "overrideReason": "Inspected by Assistant Executive Engineer", "forceStatus": "RESTORED" }`
