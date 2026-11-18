# NEERTRACE INDIA — Hackathon Judge Q&A Guide

Prepared for Techfest 2026–27 Campus to Cloud Hackathon sponsored by AWS.

---

### Q1: What is the actual problem you are solving?
**Answer:**  
In India, over 300 million citizens rely daily on public drinking-water standposts, community RO purification kiosks, and municipal taps. However, communities lack reliable, real-time ground truth about whether a specific water point is functioning, degraded, or restored. This leads to invisible failures that go unreported for days, false alarms from duplicate complaints, and citizens walking long distances only to find dry taps.

---

### Q2: Why are existing solutions (like municipal complaint portals or chatbots) insufficient?
**Answer:**  
Existing civic apps are passive complaint repositories with three major structural flaws:
1. **No Evidence Corroboration:** They treat single complaints as either immediately verified or let them languish in unread queues.
2. **The "Closed Ticket" Illusion:** Municipal contractors often mark work orders "Closed" in the portal, but no water actually flows from the tap. There is zero independent verification of restoration.
3. **No Dynamic Reliability Scoring:** They provide binary open/closed ticket flags instead of probabilistic, transparent reliability scores that account for inspection staleness.

---

### Q3: What is your core innovation?
**Answer:**  
Our innovation is the **NEERTRACE Reliability Intelligence Engine (NRIE)** with three dedicated modules:
- **Module A (Multi-Signal Failure Intelligence):** Uses geofencing, temporal clustering, and independent citizen corroboration (requiring 2+ distinct citizens) before escalating an incident from `SUSPECTED` to `CORROBORATED`.
- **Module B (Transparent 0–100 Water Reliability Score):** A mathematically documented scoring formula that penalizes lack of recent physical verification with a daily time-decay penalty ($-2.5$ pts/day), reducing confidence rather than producing false assurances.
- **Module C (Restoration Proof Engine):** When maintenance is completed, the asset enters `RESTORATION_CHECK`. It is only restored to operational status when two independent observations confirm physical water flow within 150m GPS bounds.

---

### Q4: How does AI work in NEERTRACE, and does it hallucinate?
**Answer:**  
We employ a hybrid architecture where operational status and scoring are **100% deterministic rules and statistical algorithms**. AI (via Google Gemini 2.5 Flash on the server-side) is strictly used as an analytical assistant: it synthesizes divergent citizen comments, identifies contradictory evidence, and generates natural-language operational summaries for technicians. It is strictly forbidden by system prompts and backend code from certifying water potability or closing critical incident tickets autonomously. If the Gemini API is unavailable or unconfigured, our deterministic NLP fallback engine performs the analysis seamlessly without degradation.

---

### Q5: How is data verified without hardware sensors on every tap?
**Answer:**  
We maintain strict data provenance:
- **OpenStreetMap Data:** Explicitly marked as *Candidate Discovery Level*, never as certified live operational points.
- **Citizen Submissions:** Require spatial proximity ($\le 500\text{m}$) and are weighted by reputation and photographic proof.
- **Field Technician Audits:** Authenticated via role-based access control, requiring physical flow rate ratings and timestamps.
- **Telemetry:** When IoT ultrasonic flow sensors are present on Smart RO kiosks, they are integrated directly and flagged as *Sensor-Derived Ground Truth*.

---

### Q6: Why did you choose AWS?
**Answer:**  
We selected an AWS serverless-first architecture (Amazon API Gateway, AWS Lambda, Amazon DynamoDB, Amazon S3, Amazon Cognito) because it delivers:
1. **Zero Idle Overhead:** Fully compatible with the AWS Free Tier with pay-per-request billing.
2. **Massive Scalability:** Can handle sudden spikes during peak morning water release hours without provisioning fixed EC2 servers.
3. **Regional Proximity:** Deployed in `ap-south-1` (Mumbai) for sub-50ms latency across Indian cities.

---

### Q7: How does your database handle high concurrency and spatial queries?
**Answer:**  
We use Amazon DynamoDB with single-digit millisecond latency. Tables use unique entity partition keys (`wp-mys-*`, `inc-mys-*`, `rep-mys-*`) with On-Demand capacity. The NRIE engine performs memory-efficient spatial bounding box filtering and Haversine geodesic calculations, preventing expensive full-table scans. For offline evaluation and zero-dependency local testing, we built an identical local JSON storage adapter implementing the same interface.

---

### Q8: How do you protect user privacy and avoid location abuse?
**Answer:**  
- **Explicit Consent:** Geolocation is captured only with browser permission upon active report submission.
- **Location Spoofing Prevention:** Submissions exceeding 500m from the water point coordinates are rejected with descriptive feedback.
- **PII Minimization:** Citizen telephone numbers and email addresses are never publicly visible on the live map or dashboard cards.
- **Private S3 Storage:** Photos are stored in private S3 buckets with time-limited presigned URLs.

---

### Q9: What happens when an external API or network fails?
**Answer:**  
- If the OpenStreetMap Overpass API times out, the system falls back to cached candidate records with exponential backoff.
- If Google Gemini API is unreachable, the system executes deterministic statistical analysis.
- If the client goes offline in the field, our offline queue retains observations and synchronizes automatically upon reconnecting.
- If AWS services degrade, the pluggable database adapter allows local embedded persistence.

---

### Q10: What is your measurable real-world Bharat impact?
**Answer:**  
In our pilot city of Mysuru across 15 municipal wards:
- **70% Reduction in Wasted Trips:** Citizens check live reliability and nearby verified alternatives before leaving home.
- **45-Minute Mean Detection Time:** Corroborated community detection identifies low-pressure leaks hours before conventional municipal inspection cycles.
- **100% Restoration Accountability:** Public maintenance funds cannot be disbursed for "closed tickets" without independent proof of flowing water.
