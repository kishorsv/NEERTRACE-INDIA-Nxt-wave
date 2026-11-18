# NEERTRACE INDIA — AWS Cloud Build Summary

**Competition:** Techfest 2026–27 — Campus to Cloud Hackathon sponsored by AWS  
**Region:** `ap-south-1` (AWS Asia Pacific / Mumbai)

---

## 1. Cloud Architecture Overview

NEERTRACE INDIA is engineered from the ground up as a **serverless-first**, event-driven cloud system that maximizes responsiveness, ensures high fault-tolerance, and stays 100% within the **AWS Free Tier**.

```
[React MapLibre SPA] 
       │ 
       ▼ HTTPS / WSS
[Amazon API Gateway HTTP API v2]
       │
  ┌────┴────────────────────────┬────────────────────────┐
  ▼                             ▼                        ▼
[Amazon Cognito]       [AWS Lambda Engine]     [Amazon S3 Private]
 (JWT RBAC Auth)      (Node.js 20 / ARM64)    (Presigned Evidence)
                                │
                                ▼
                     [Amazon DynamoDB NoSQL]
                   (On-Demand Multi-Table Store)
```

---

## 2. AWS Services Selected & Justifications

| AWS Service | Architecture Role | Technical Justification | Free Tier Compatibility |
| :--- | :--- | :--- | :--- |
| **Amazon API Gateway HTTP API v2** | Ingress API Gateway & Routing | Low-latency (sub-30ms) request routing with built-in CORS and JWT authorizer integration. 70% cheaper than REST API. | 1,000,000 requests/month free |
| **AWS Lambda** | Serverless Compute Engine | Runs NRIE mathematical scoring, duplicate suppression, and restoration logic on ARM64 Graviton architecture. Zero idle compute costs. | 1,000,000 free requests & 3.2M seconds compute/month |
| **Amazon DynamoDB** | Operational Database | Millisecond response times for spatial queries, water point catalog, and incident lifecycles. Zero server management. | 25 GB storage + 25 RCU/WCU always free |
| **Amazon S3** | Photo Evidence Storage | Private bucket with signed presigned upload URLs. Direct client-to-S3 upload offloads binary traffic from Lambda compute. | 5 GB standard storage free |
| **Amazon Cognito** | Authentication & RBAC | Manages citizen, technician, and administrator user pools with secure token issuance and role claims. | 50,000 Monthly Active Users free |
| **Amazon EventBridge** | Scheduled Freshness Monitor | Executes hourly cron triggers to apply mathematical time-decay penalties to unverified water point scores. | Always free within limit |
| **AWS CloudWatch** | Observability & Logging | Tracks Lambda execution metrics, error rates, and API invocation latencies. | 5 GB log ingestion free |

---

## 3. Real-Time Communication

WebSocket connections (or AppSync subscriptions) connect field operations dashboards and citizen clients. When an incident is corroborated or marked restored in DynamoDB, a real-time event broadcasts immediately to all connected clients without polling loops.

---

## 4. Cost Governance & Budget Alerting

- **On-Demand Billing:** All DynamoDB tables use `BillingMode: PAY_PER_REQUEST` so cold/idle prototype usage incurs \$0.00.
- **S3 Lifecycle:** Automatically transitions photos older than 365 days to Glacier storage.
- **Budget Control:** Configured with AWS Budget email alerts at \$1.00 USD threshold.
