# NEERTRACE INDIA — Security & Data Protection Policy

---

## 1. Role-Based Access Control (RBAC)

The system enforces four distinct operational roles with strict least-privilege boundaries:

1. **Citizen (`CITIZEN`):**
   - Permitted: Read water points, submit geotagged reports with user consent, view nearby alternatives, track submitted report statuses.
   - Denied: Cannot access administrative consoles, assign work orders, delete water points, or verify incidents.
2. **Field Worker (`FIELD_WORKER`):**
   - Permitted: View assigned maintenance work orders, submit physical verification inspections (TDS, flow rating, photos), update work order status to `IN_PROGRESS` and `COMPLETED`.
   - Denied: Cannot modify unassigned jobs or apply administrator restoration overrides.
3. **Operations Manager (`OPERATIONS_MANAGER`):**
   - Permitted: Review incident queue, formally verify incidents, dispatch technicians, trigger restoration requests, trigger OSM sync.
4. **Super Administrator (`SUPER_ADMIN`):**
   - Permitted: Full system oversight, user role management, data source configurations, audit log access, manual restoration override.

---

## 2. Secrets Management & Environment Separation

- **Zero Hardcoded Secrets:** Credentials, AWS keys, and Google Gemini API keys are never stored in source code.
- **Environment Isolation:** `.env.example` is committed with variable templates only. Actual secrets are passed via AWS Secrets Manager or Lambda environment variables in production.
- **Client Side Isolation:** The React frontend only consumes versioned REST endpoints (`/api/v1/*`). No cloud database credentials or LLM API keys are ever bundled or exposed in frontend static assets.

---

## 3. Storage & Upload Security

- **Private S3 Buckets:** Amazon S3 evidence storage is configured with `BlockPublicAcls: true` and `BlockPublicPolicy: true`.
- **Presigned URLs:** All photo uploads utilize time-limited (15-minute expiration) presigned S3 URLs generated exclusively by authenticated server-side handlers.
- **Input Sanitization & MIME Validation:** Uploaded files are restricted to image formats (`image/jpeg`, `image/png`) with a strict 10MB file-size ceiling.

---

## 4. Civic Audit Trail & Provenance

Every state-altering event (incident verification, technician dispatch, maintenance status update, manual override) generates an immutable `AuditLog` entry recording:
- Actor ID & Full Name
- Role & Source IP
- Target Entity & Unique Identifier
- Exact mutation payload and documented justification.
