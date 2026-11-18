# NEERTRACE INDIA — Architecture Specification

## 1. Architectural Philosophy

NEERTRACE INDIA addresses the critical failure modes of conventional civic systems by operating on three foundational principles:
1. **Never conflate unverified reports with confirmed ground truth:** A single citizen submission initiates a `SUSPECTED` lifecycle state, never an immediate confirmed failure.
2. **Never claim physical water flow measurement without connected telemetry:** When sensors are absent, the platform transparently designates data as *Citizen-Corroborated* or *Physically Inspected*, decaying confidence over time.
3. **Never accept closed work orders without restoration proof:** Maintenance completion generates an independent restoration challenge requiring multi-source physical observation of water flow.

---

## 2. Component Architecture

### A. Frontend Layer
- **Framework:** React 18 with TypeScript and Vite.
- **Styling & Design System:** Tailwind CSS with an enterprise midnight-navy palette (`#0B132B`, `#1C2541`) and high-contrast aqua/water accents (`#00B4D8`, `#48CAE4`).
- **Geospatial Mapping:** MapLibre GL JS centered on Mysuru (`[76.6394, 12.2958]`) rendering real-time vector status markers with customized cluster layers.
- **Client State:** Zero bloated global stores; React Context for authentication and reactive WebSocket event stream for instantaneous status updates.

### B. NEERTRACE Reliability Intelligence Engine (NRIE)
Implemented in `@neertrace/shared` to allow identical deterministic calculation on both AWS Lambda backend and edge clients:
- **Haversine Geodesic Distance:** $\mathcal{O}(1)$ real-time coordinate validation against verified municipal bounds.
- **Multi-Signal Corroborator:** Suppresses duplicate reports from identical device fingerprints or users within 6 hours. Groups independent reports within 250m radius and 12-hour windows.
- **Restoration Proof Engine:** Evaluates independent physical observations ($N \ge 2$) confirming `isWaterFlowing === true` within 150m radius before clearing active incidents.

### C. Backend API & Storage Adapters
- **Router:** Express REST API with versioned endpoints (`/api/v1/*`).
- **Pluggable Storage Adapter Pattern:**
  - `LocalJsonDatabase`: File-locked, atomic JSON persistence for zero-dependency local execution, automated CI tests, and offline demonstrations.
  - `DynamoDbAdapter`: AWS SDK v3 DocumentClient implementation communicating with Amazon DynamoDB tables with On-Demand billing.
- **File Storage Adapter:**
  - Amazon S3 presigned PUT/GET URLs for private, signed photographic evidence storage.
  - Local disk storage fallback for isolated development.

### D. AI Intelligence Layer
- **Hybrid Architecture:** Deterministic rule-based statistical anomaly detection as primary engine + optional Google Gemini 2.5 Flash server-side integration.
- Strictly strictly governed: The LLM analyzes conflicting evidence, produces concise incident briefs, and explains mathematical score factors, but is **never** permitted to certify water potability or close critical tickets autonomously.

---

## 3. Data Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Citizen1 as Citizen 1 (Ananya)
    actor Citizen2 as Citizen 2 (Praveen)
    participant NRIE as NRIE Engine
    participant DB as DynamoDB
    actor Ops as Operations Manager
    actor Worker as Field Worker (Ramesh)

    Citizen1->>NRIE: POST /reports (No Water, Geotag, Photo)
    NRIE->>DB: Save Report (Confidence: 88%)
    NRIE->>DB: Create Incident (Status: SUSPECTED)
    
    Citizen2->>NRIE: POST /reports (Same Water Point, Geotag)
    NRIE->>NRIE: Corroboration Engine Check (Distinct Citizen, <250m)
    NRIE->>DB: Transition Incident -> CORROBORATED
    NRIE->>DB: Reduce Water Point Reliability Score (-35 pts)

    Ops->>NRIE: POST /incidents/:id/verify
    NRIE->>DB: Transition Incident -> VERIFIED
    NRIE->>DB: Update Water Point -> UNAVAILABLE

    Ops->>NRIE: POST /incidents/:id/assign (Worker: Ramesh)
    NRIE->>DB: Create MaintenanceJob (Status: SCHEDULED)

    Worker->>NRIE: PATCH /maintenance/:id/progress (Status: COMPLETED)
    NRIE->>DB: Create RestorationProof (Status: PENDING_EVIDENCE)
    NRIE->>DB: Transition Incident -> RESTORATION_CHECK

    Worker->>NRIE: POST /restoration/:id/observe (Flow: TRUE)
    Citizen1->>NRIE: POST /restoration/:id/observe (Flow: TRUE)
    NRIE->>NRIE: Evaluate Proof (2 Distinct Observers, Flow Confirmed)
    NRIE->>DB: Transition Incident -> RESOLVED
    NRIE->>DB: Restore Water Point -> OPERATIONAL (Score: 94/100)
```
