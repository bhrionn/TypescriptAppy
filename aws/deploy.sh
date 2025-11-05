#!/bin/bash

# Deploy TypeScript SPA to AWS
# This script deploys the application using AWS CloudFormation StackSets

set -e

# Configuration
ENVIRONMENT=${1:-production}
AWS_REGION=${2:-us-east-1}
STACK_PREFIX="${ENVIRONMENT}-typescript-spa"

echo "========================================="
echo "AWS Deployment Script"
echo "Environment: $ENVIRONMENT"
echo "Region: $AWS_REGION"
echo "========================================="

# Check AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo "Error: AWS CLI is not installed"
    exit 1
fi

# Check if AWS credentials are configured
if ! aws sts get-caller-identity &> /dev/null; then
    echo "Error: AWS credentials not configured"
    exit 1
fi

# Get AWS Account ID
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
echo "AWS Account ID: $ACCOUNT_ID"

# Create deployment bucket if it doesn't exist
DEPLOYMENT_BUCKET="${ENVIRONMENT}-deployment-artifacts-${ACCOUNT_ID}"
if ! aws s3 ls "s3://${DEPLOYMENT_BUCKET}" 2>&1 > /dev/null; then
    echo "Creating deployment bucket: ${DEPLOYMENT_BUCKET}"
    aws s3 mb "s3://${DEPLOYMENT_BUCKET}" --region $AWS_REGION
    aws s3api put-bucket-versioning \
        --bucket "${DEPLOYMENT_BUCKET}" \
        --versioning-configuration Status=Enabled
fi

# Upload CloudFormation templates to S3
echo "Uploading CloudFormation templates..."
aws s3 sync aws/cloudformation/ "s3://${DEPLOYMENT_BUCKET}/cloudformation/" \
    --region $AWS_REGION \
    --delete

# Deploy StackSet (Infrastructure)
echo "Deploying StackSet infrastructure..."
aws cloudformation deploy \
    --template-file aws/cloudformation/00-stackset.yml \
    --stack-name "${STACK_PREFIX}-stackset" \
    --parameter-overrides \
        Environment=$ENVIRONMENT \
    --capabilities CAPABILITY_NAMED_IAM \
    --region $AWS_REGION \
    --no-fail-on-empty-changeset

# Deploy Network Stack
echo "Deploying network infrastructure..."
aws cloudformation deploy \
    --template-file aws/cloudformation/01-network.yml \
    --stack-name "${STACK_PREFIX}-network" \
    --parameter-overrides \
        Environment=$ENVIRONMENT \
    --capabilities CAPABILITY_IAM \
    --region $AWS_REGION \
    --no-fail-on-empty-changeset

# Deploy API Gateway Stack
echo "Deploying API Gateway..."
aws cloudformation deploy \
    --template-file aws/cloudformation/02-api-gateway.yml \
    --stack-name "${STACK_PREFIX}-api" \
    --parameter-overrides \
        Environment=$ENVIRONMENT \
    --capabilities CAPABILITY_NAMED_IAM \
    --region $AWS_REGION \
    --no-fail-on-empty-changeset

# Get API endpoint
API_ENDPOINT=$(aws cloudformation describe-stacks \
    --stack-name "${STACK_PREFIX}-api" \
    --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
    --output text \
    --region $AWS_REGION)

echo "API Endpoint: $API_ENDPOINT"

# Deploy CloudFront Stack
echo "Deploying CloudFront distribution..."
aws cloudformation deploy \
    --template-file aws/cloudformation/03-cloudfront.yml \
    --stack-name "${STACK_PREFIX}-cloudfront" \
    --parameter-overrides \
        Environment=$ENVIRONMENT \
    --capabilities CAPABILITY_IAM \
    --region $AWS_REGION \
    --no-fail-on-empty-changeset

# Get CloudFront distribution ID and domain
CLOUDFRONT_DIST_ID=$(aws cloudformation describe-stacks \
    --stack-name "${STACK_PREFIX}-cloudfront" \
    --query 'Stacks[0].Outputs[?OutputKey==`CloudFrontDistributionId`].OutputValue' \
    --output text \
    --region $AWS_REGION)

CLOUDFRONT_DOMAIN=$(aws cloudformation describe-stacks \
    --stack-name "${STACK_PREFIX}-cloudfront" \
    --query 'Stacks[0].Outputs[?OutputKey==`CloudFrontDomainName`].OutputValue' \
    --output text \
    --region $AWS_REGION)

WEBSITE_BUCKET=$(aws cloudformation describe-stacks \
    --stack-name "${STACK_PREFIX}-cloudfront" \
    --query 'Stacks[0].Outputs[?OutputKey==`WebsiteBucketName`].OutputValue' \
    --output text \
    --region $AWS_REGION)

echo "CloudFront Distribution ID: $CLOUDFRONT_DIST_ID"
echo "CloudFront Domain: $CLOUDFRONT_DOMAIN"
echo "Website Bucket: $WEBSITE_BUCKET"

# Build the application
echo "Building application..."
npm run build

# Update API endpoint in built files
echo "Configuring API endpoint..."
# This would be better done with environment variables during build
# For now, we'll create a config file
cat > dist/config.js << EOF
window.APP_CONFIG = {
  API_BASE_URL: '${API_ENDPOINT}'
};
EOF

# Upload to S3
echo "Uploading application to S3..."
aws s3 sync dist/ "s3://${WEBSITE_BUCKET}/" \
    --delete \
    --cache-control "public, max-age=31536000" \
    --region $AWS_REGION

# Update index.html with no-cache
aws s3 cp dist/index.html "s3://${WEBSITE_BUCKET}/index.html" \
    --cache-control "no-cache" \
    --region $AWS_REGION

# Invalidate CloudFront cache
echo "Invalidating CloudFront cache..."
aws cloudfront create-invalidation \
    --distribution-id $CLOUDFRONT_DIST_ID \
    --paths "/*" \
    --region $AWS_REGION

echo "========================================="
echo "Deployment Complete!"
echo "Website URL: https://${CLOUDFRONT_DOMAIN}"
echo "API Endpoint: ${API_ENDPOINT}"
echo "========================================="
