# NEERTRACE INDIA — Deployment Guide

This guide details deploying NEERTRACE INDIA both locally (for rapid development and testing) and to the AWS Cloud (ap-south-1 Mumbai region) for production hackathon judging.

---

## 1. Local Deployment (Zero AWS Account Required)

NEERTRACE includes an embedded, high-fidelity local database and file storage engine that mirrors the DynamoDB and S3 schema identically.

```bash
# 1. Install dependencies
pnpm install

# 2. Build shared intelligence engine
pnpm build:shared

# 3. Seed verified Mysuru pilot data
pnpm seed

# 4. Start backend API & WebSocket server (Port 5000)
pnpm dev:backend

# 5. In a second terminal, start frontend (Port 5173)
pnpm dev:frontend
```
Open your browser at `http://localhost:5173`. Use the **Demo Persona Switcher** in the navbar to test as Citizen, Field Worker, Operations Manager, or Super Admin.

---

## 2. AWS Cloud Deployment (Serverless SAM)

The architecture is designed to operate completely within the **AWS Free Tier**:
- **AWS Lambda:** 1 Million free requests/month.
- **Amazon DynamoDB:** 25 GB storage + 25 Read/Write Capacity Units.
- **Amazon S3:** 5 GB standard storage.
- **Amazon API Gateway:** 1 Million HTTP API calls/month.

### Deployment Steps:
1. Ensure AWS CLI and AWS SAM CLI are installed:
   ```bash
   aws --version
   sam --version
   ```
2. Configure AWS credentials:
   ```bash
   aws configure
   # Enter AWS Access Key ID, Secret Key, and Region (ap-south-1)
   ```
3. Run automated deployment script:
   - **Linux / macOS:**
     ```bash
     chmod +x scripts/deploy-aws.sh
     ./scripts/deploy-aws.sh
     ```
   - **Windows PowerShell:**
     ```powershell
     .\scripts\deploy-aws.ps1
     ```

### Cloud Outputs:
After deployment, SAM outputs:
- `ApiEndpoint`: The live API Gateway URL (`https://<id>.execute-api.ap-south-1.amazonaws.com/prod`)
- `CognitoUserPoolId` & `CognitoClientId`
- `S3BucketName`: Storage bucket for evidence uploads.

---

## 3. Cost & Free Tier Controls

To ensure zero unexpected costs:
- **Billing Alerts:** Configure an AWS Budget alert at \$1.00 USD.
- **DynamoDB Billing:** Explicitly set to `BillingMode: PAY_PER_REQUEST` so costs are strictly \$0 when idle.
- **S3 Lifecycle:** Automatic transition of photos older than 365 days to Glacier.
- **AI Inference:** The system defaults to deterministic statistical analysis, calling Gemini only when a valid API key is present.
