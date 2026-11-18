# NEERTRACE INDIA

> **Tagline:** Every Drop. Every Location. Every Moment.  
> **Category:** Artificial Intelligence, Real-Time Data Intelligence, Infrastructure Reliability, Geospatial Computing, AWS Cloud  
> **Competition:** Techfest 2026–27 — Campus to Cloud Hackathon sponsored by AWS  
> **Pilot Implementation:** Mysuru, Karnataka, India (Wards 1–15)

---

## Executive Summary

**NEERTRACE INDIA** is a functional, evidence-driven public infrastructure reliability platform that detects, verifies, tracks, and helps prevent drinking-water access failures across Indian urban and rural communities.

Unlike static grievance portals or generic complaint dashboards, NEERTRACE operates an application-specific intelligence engine called the **NEERTRACE Reliability Intelligence Engine (NRIE)**. NRIE continually synthesizes geotagged citizen submissions, independent corroboration, physical field technician audits, and IoT sensor telemetry to generate transparent 0–100 Water Reliability Scores and enforce cryptographic-level restoration proof before marking public taps restored.

---

## 3 Core Innovation Modules

### Module A — Multi-Signal Failure Intelligence
- Real-time geofenced incident detection (Haversine spatial validation with 500m threshold).
- Intelligent duplicate report suppression within spatial/temporal cool-down windows.
- Independent-user corroboration: A single report marks an incident `SUSPECTED`; at least 2 distinct independent citizens must corroborate before escalation to `CORROBORATED`.
- Report confidence weighting (0–100) combining distance decay, photo presence, and citizen reputation.

### Module B — Transparent 0–100 Water Reliability Score
- Mathematically transparent score:
  $$\text{Score} = \text{Baseline}(85) + \text{RecentVerifiedBonus}(15) - \text{TimeDecay} - \text{IncidentPenalty}$$
- Mathematical time-decay penalty ($-2.5$ pts/day) when physical ground audits go stale, reducing confidence rather than producing false positive assurances.
- Fully explainable rationale generated deterministically and complemented by server-side Gemini AI.

### Module C — Proprietary Restoration Proof Engine
- Overcomes the "Closed Ticket" illusion where contractors report jobs done without water flowing.
- When maintenance is marked complete, the point enters `RESTORATION_CHECK`.
- Requires 2 independent field observations confirming physical water flow within GPS bounds ($\le 150\text{m}$) before transitioning to `OPERATIONAL`.
- Administrative overrides require documented justification and generate immutable civic audit logs.

---

## System Architecture

```mermaid
flowchart TD
    subgraph Citizens_And_Field["Ground Reality"]
        C1["Citizen (Mobile Web)"]
        FW["Field Technician"]
        IOT["IoT Kiosk Sensors"]
    end

    subgraph AWS_Cloud["AWS Serverless Cloud (ap-south-1)"]
        APIGW["Amazon API Gateway HTTP API v2"]
        LAMBDA["AWS Lambda (Node.js 20 / TypeScript)"]
        NRIE["NRIE Reliability Intelligence Engine"]
        DDB[("Amazon DynamoDB (On-Demand)")]
        S3[("Amazon S3 Private Evidence Storage")]
        COG["Amazon Cognito (RBAC)"]
        EB["Amazon EventBridge (Scheduled Checks)"]
        WS["WebSocket Notification Stream"]
    end

    C1 -->|Geotagged Report & Photo| APIGW
    FW -->|Work Order Progress & Flow Audit| APIGW
    IOT -->|Flow & Pressure Telemetry| APIGW

    APIGW --> COG
    APIGW --> LAMBDA
    LAMBDA --> NRIE
    NRIE <--> DDB
    NRIE --> S3
    NRIE --> WS
    EB -->|Hourly Decay Recalculation| LAMBDA
```

---

## Monorepo Project Structure

```
neertrace-india/
├── frontend/               # React 18, TypeScript, Tailwind CSS, MapLibre GL
├── backend/                # Express & AWS Lambda Handlers, DynamoDB/Local DB adapters
├── shared/                 # Shared TypeScript models, NRIE scoring engine, constants
├── infrastructure/         # AWS SAM CloudFormation template (template.yaml)
├── tests/                  # Automated Vitest unit, integration, and E2E pilot tests
├── docs/                   # Hackathon deliverables (Idea Brief, AWS Summary, Q&A, Video Script)
├── scripts/                # AWS deployment scripts (deploy-aws.sh, deploy-aws.ps1)
└── .github/workflows/      # Automated CI/CD test and build pipeline
```

---

## Quick Start (Local Development)

### Prerequisites
- Node.js >= 20.x
- pnpm >= 9.x or npm

### Installation & Execution
```bash
# 1. Clone repository
git clone https://github.com/your-org/neertrace-india.git
cd neertrace-india

# 2. Install dependencies across workspace
pnpm install

# 3. Build shared intelligence engine
pnpm build:shared

# 4. Run automated tests (17/17 passing)
pnpm test

# 5. Start Backend & Frontend concurrently
pnpm dev:backend   # Runs on http://localhost:5000
pnpm dev:frontend  # Runs on http://localhost:5173
```

---

## Demo Credentials (1-Click Switcher in UI)

| Role | Email | Password | Primary Permissions |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@neertrace.gov.in` | `Admin@123` | System oversight, role management, audit logs, OSM sync |
| **Operations Manager** | `ops@neertrace.gov.in` | `Ops@123` | Incident verification, worker dispatch, restoration sign-off |
| **Field Technician** | `ramesh.field@neertrace.gov.in` | `Worker@123` | Maintenance work orders, flow inspection checklist, photo uploads |
| **Citizen** | `ananya.citizen@gmail.com` | `Citizen@123` | Geotagged failure reports, view nearby verified alternatives |

---

## Automated Verification & Testing

NEERTRACE includes automated test suites covering:
1. **NRIE Mathematical Scoring:** Distance decay, reputation factors, duplicate suppression.
2. **13-Step End-to-End Pilot Flow:** Simulates a complete lifecycle in Saraswathipuram, Mysuru from citizen report to second independent corroboration, admin verification, dispatch, repair, 2-observation restoration proof, and database resolution.
3. **RBAC & Security:** Asserts Citizen role cannot escalate privileges or create unauthorized water points.

```bash
pnpm test
```
**Result:** 3 test files, 17 tests passed (100% pass rate).

---

## License

Built for Techfest 2026–27. Open-source under Apache 2.0.
