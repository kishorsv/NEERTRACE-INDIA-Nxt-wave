#!/usr/bin/env bash
# ==============================================================================
# NEERTRACE INDIA — AWS Cloud Deployment Script
# ==============================================================================

set -e

STACK_NAME="neertrace-india"
REGION="ap-south-1"

echo "========================================================"
echo "  Deploying NEERTRACE INDIA to AWS ($REGION)"
echo "========================================================"

# Step 1: Build Shared & Backend
echo "1. Building Shared & Backend packages..."
pnpm build:shared
pnpm build:backend

# Step 2: Build Frontend
echo "2. Building Frontend SPA..."
pnpm build:frontend

# Step 3: Check SAM CLI
if ! command -v sam &> /dev/null; then
    echo "AWS SAM CLI not found. Please install SAM CLI to deploy CloudFormation stack."
    echo "Reference: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html"
    exit 1
fi

# Step 4: SAM Build & Deploy
echo "3. Packaging serverless infrastructure with AWS SAM..."
cd infrastructure
sam build --template template.yaml

echo "4. Deploying CloudFormation Stack ($STACK_NAME)..."
sam deploy \
    --stack-name "$STACK_NAME" \
    --region "$REGION" \
    --capabilities CAPABILITY_IAM \
    --resolve-s3 \
    --no-confirm-changeset

echo "========================================================"
echo "  NEERTRACE INDIA successfully deployed to AWS!"
echo "========================================================"
