# ==============================================================================
# NEERTRACE INDIA — AWS Cloud Deployment Script (PowerShell)
# ==============================================================================

$ErrorActionPreference = "Stop"
$StackName = "neertrace-india"
$Region = "ap-south-1"

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Deploying NEERTRACE INDIA to AWS ($Region)" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

# Step 1: Build Shared & Backend
Write-Host "1. Building Shared & Backend packages..." -ForegroundColor Yellow
pnpm build:shared
pnpm build:backend

# Step 2: Build Frontend
Write-Host "2. Building Frontend SPA..." -ForegroundColor Yellow
pnpm build:frontend

# Step 3: Check SAM CLI
if (-not (Get-Command sam -ErrorAction SilentlyContinue)) {
    Write-Host "AWS SAM CLI not found. Please install AWS SAM CLI to deploy CloudFormation stack." -ForegroundColor Red
    Write-Host "Reference: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html" -ForegroundColor Yellow
    exit 1
}

# Step 4: SAM Deploy
Write-Host "3. Packaging serverless infrastructure with AWS SAM..." -ForegroundColor Yellow
Push-Location infrastructure
try {
    sam build --template template.yaml
    sam deploy `
        --stack-name $StackName `
        --region $Region `
        --capabilities CAPABILITY_IAM `
        --resolve-s3 `
        --no-confirm-changeset
} finally {
    Pop-Location
}

Write-Host "========================================================" -ForegroundColor Green
Write-Host "  NEERTRACE INDIA successfully deployed to AWS!" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green
