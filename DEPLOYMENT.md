# Deployment Guide

This guide provides step-by-step instructions for deploying the TypeScript SPA application to AWS.

## Prerequisites

Before you begin, ensure you have the following:

1. **AWS Account**: Active AWS account with appropriate permissions
2. **AWS CLI**: Version 2.x or later installed and configured
3. **Node.js**: Version 18.x or later
4. **npm**: Version 9.x or later
5. **Git**: For version control

## AWS Permissions Required

The IAM user/role used for deployment needs the following permissions:

- CloudFormation full access
- S3 full access (for deployment buckets)
- VPC and networking permissions
- Lambda and API Gateway permissions
- DynamoDB permissions
- CloudFront permissions
- IAM role creation permissions
- CloudWatch Logs permissions

For production, create a specific IAM policy with least-privilege access.

## Initial Setup

### 1. Configure AWS CLI

```bash
aws configure
```

Provide:
- AWS Access Key ID
- AWS Secret Access Key
- Default region (e.g., us-east-1)
- Default output format (json)

Verify configuration:
```bash
aws sts get-caller-identity
```

### 2. Clone and Setup Repository

```bash
git clone https://github.com/bhrionn/TypescriptAppy.git
cd TypescriptAppy
npm install
```

### 3. Build the Application

```bash
npm run build
```

## Deployment Options

### Option 1: Automated Deployment (Recommended)

Use the provided deployment script for a fully automated deployment:

```bash
chmod +x aws/deploy.sh
./aws/deploy.sh production us-east-1
```

This script will:
1. Create deployment S3 bucket
2. Upload CloudFormation templates
3. Deploy all infrastructure stacks
4. Build the application
5. Upload to S3
6. Invalidate CloudFront cache
7. Display the website URL

### Option 2: Manual Deployment

Deploy each stack individually:

#### Step 1: Deploy StackSet Configuration

```bash
aws cloudformation deploy \
  --template-file aws/cloudformation/00-stackset.yml \
  --stack-name production-stackset \
  --parameter-overrides Environment=production \
  --capabilities CAPABILITY_NAMED_IAM \
  --region us-east-1
```

#### Step 2: Deploy Network Infrastructure

```bash
aws cloudformation deploy \
  --template-file aws/cloudformation/01-network.yml \
  --stack-name production-network \
  --parameter-overrides Environment=production \
  --capabilities CAPABILITY_IAM \
  --region us-east-1
```

#### Step 3: Deploy API Gateway and Lambda

```bash
aws cloudformation deploy \
  --template-file aws/cloudformation/02-api-gateway.yml \
  --stack-name production-api \
  --parameter-overrides Environment=production \
  --capabilities CAPABILITY_NAMED_IAM \
  --region us-east-1
```

#### Step 4: Deploy CloudFront Distribution

```bash
aws cloudformation deploy \
  --template-file aws/cloudformation/03-cloudfront.yml \
  --stack-name production-cloudfront \
  --parameter-overrides Environment=production \
  --capabilities CAPABILITY_IAM \
  --region us-east-1
```

#### Step 5: Get Stack Outputs

```bash
# Get API Endpoint
aws cloudformation describe-stacks \
  --stack-name production-api \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
  --output text

# Get CloudFront Domain
aws cloudformation describe-stacks \
  --stack-name production-cloudfront \
  --query 'Stacks[0].Outputs[?OutputKey==`CloudFrontDomainName`].OutputValue' \
  --output text

# Get S3 Bucket Name
aws cloudformation describe-stacks \
  --stack-name production-cloudfront \
  --query 'Stacks[0].Outputs[?OutputKey==`WebsiteBucketName`].OutputValue' \
  --output text
```

#### Step 6: Upload Application to S3

```bash
# Build the application
npm run build

# Upload to S3
aws s3 sync dist/ s3://YOUR-BUCKET-NAME/ \
  --delete \
  --cache-control "public, max-age=31536000"

# Update index.html with no-cache
aws s3 cp dist/index.html s3://YOUR-BUCKET-NAME/index.html \
  --cache-control "no-cache"
```

#### Step 7: Invalidate CloudFront Cache

```bash
aws cloudfront create-invalidation \
  --distribution-id YOUR-DISTRIBUTION-ID \
  --paths "/*"
```

## Multi-Region Deployment

For multi-region deployments using StackSets:

```bash
# Create stack instances
aws cloudformation create-stack-instances \
  --stack-set-name production-network-stackset \
  --accounts YOUR_ACCOUNT_ID \
  --regions us-east-1 us-west-2 eu-west-1 \
  --parameter-overrides Environment=production
```

## Environment Configuration

### Development Environment

```bash
./aws/deploy.sh development us-east-1
```

### Staging Environment

```bash
./aws/deploy.sh staging us-east-1
```

### Production Environment

```bash
./aws/deploy.sh production us-east-1
```

## Post-Deployment Verification

### 1. Verify Stack Status

```bash
aws cloudformation describe-stacks \
  --stack-name production-cloudfront \
  --query 'Stacks[0].StackStatus'
```

Expected output: `CREATE_COMPLETE` or `UPDATE_COMPLETE`

### 2. Test API Endpoint

```bash
curl https://YOUR-API-ENDPOINT/v1/items
```

### 3. Access Website

Open the CloudFront URL in a browser:
```
https://YOUR-CLOUDFRONT-DOMAIN.cloudfront.net
```

### 4. Check CloudWatch Logs

```bash
# Lambda logs
aws logs tail /aws/lambda/production-get-items --follow

# API Gateway logs
aws logs tail /aws/apigateway/production-crud-api --follow
```

## Updating the Application

### Update Application Code

1. Make code changes
2. Build: `npm run build`
3. Deploy: `./aws/deploy.sh production us-east-1`

### Update Infrastructure

1. Modify CloudFormation templates
2. Deploy specific stack:
   ```bash
   aws cloudformation deploy \
     --template-file aws/cloudformation/02-api-gateway.yml \
     --stack-name production-api \
     --parameter-overrides Environment=production \
     --capabilities CAPABILITY_NAMED_IAM
   ```

## Rollback

### Application Rollback

S3 versioning is enabled, so you can restore a previous version:

```bash
# List versions
aws s3api list-object-versions \
  --bucket YOUR-BUCKET-NAME \
  --prefix index.html

# Restore specific version
aws s3api copy-object \
  --bucket YOUR-BUCKET-NAME \
  --copy-source YOUR-BUCKET-NAME/index.html?versionId=VERSION-ID \
  --key index.html
```

### Infrastructure Rollback

CloudFormation supports automatic rollback on failure. To manually rollback:

```bash
# Delete the stack (returns to previous state)
aws cloudformation delete-stack --stack-name production-cloudfront

# Redeploy previous version
aws cloudformation deploy \
  --template-file aws/cloudformation/03-cloudfront.yml.backup \
  --stack-name production-cloudfront \
  --parameter-overrides Environment=production
```

## Monitoring

### CloudWatch Dashboards

Create a custom dashboard:

```bash
aws cloudwatch put-dashboard \
  --dashboard-name TypeScriptSPA \
  --dashboard-body file://monitoring/dashboard.json
```

### CloudWatch Alarms

Alarms are automatically created for:
- CloudFront 4xx errors
- CloudFront 5xx errors
- Lambda errors
- API Gateway errors

View alarms:
```bash
aws cloudwatch describe-alarms \
  --alarm-name-prefix production
```

## Troubleshooting

### Stack Creation Failed

```bash
# View stack events
aws cloudformation describe-stack-events \
  --stack-name STACK-NAME \
  --max-items 20

# View failure reason
aws cloudformation describe-stack-events \
  --stack-name STACK-NAME \
  --query 'StackEvents[?ResourceStatus==`CREATE_FAILED`]'
```

### Lambda Function Errors

```bash
# View recent errors
aws logs filter-log-events \
  --log-group-name /aws/lambda/production-get-items \
  --filter-pattern "ERROR"

# View specific invocation
aws logs get-log-events \
  --log-group-name /aws/lambda/production-get-items \
  --log-stream-name STREAM-NAME
```

### API Gateway Issues

```bash
# Test API endpoint
aws apigateway test-invoke-method \
  --rest-api-id API-ID \
  --resource-id RESOURCE-ID \
  --http-method GET
```

### CloudFront Issues

```bash
# Check distribution status
aws cloudfront get-distribution \
  --id DISTRIBUTION-ID \
  --query 'Distribution.Status'

# List invalidations
aws cloudfront list-invalidations \
  --distribution-id DISTRIBUTION-ID
```

## Cost Management

### Estimate Monthly Costs

Use AWS Cost Explorer or the Simple Monthly Calculator to estimate costs based on:
- Number of requests
- Data transfer
- Storage requirements
- Lambda execution time

### Cost Optimization Tips

1. Use CloudFront caching effectively
2. Enable DynamoDB auto-scaling (if switching from on-demand)
3. Set up S3 lifecycle policies
4. Use Lambda provisioned concurrency only when needed
5. Monitor and delete unused resources

### Delete All Resources

To completely remove the deployment:

```bash
# Delete in reverse order
aws cloudformation delete-stack --stack-name production-cloudfront
aws cloudformation wait stack-delete-complete --stack-name production-cloudfront

aws cloudformation delete-stack --stack-name production-api
aws cloudformation wait stack-delete-complete --stack-name production-api

aws cloudformation delete-stack --stack-name production-network
aws cloudformation wait stack-delete-complete --stack-name production-network

aws cloudformation delete-stack --stack-name production-stackset
aws cloudformation wait stack-delete-complete --stack-name production-stackset

# Delete S3 buckets (must be empty first)
aws s3 rm s3://production-typescript-spa-ACCOUNT-ID --recursive
aws s3 rb s3://production-typescript-spa-ACCOUNT-ID
```

## Security Best Practices

1. **Use IAM roles** instead of long-term credentials
2. **Enable MFA** for AWS account
3. **Use CloudTrail** for audit logging
4. **Enable GuardDuty** for threat detection
5. **Rotate credentials** regularly
6. **Use AWS Secrets Manager** for sensitive data
7. **Enable VPC Flow Logs** for network monitoring
8. **Use AWS WAF** with CloudFront (additional configuration required)
9. **Enable S3 bucket logging**
10. **Use AWS Config** for compliance checking

## Support

For issues related to:
- **AWS Services**: AWS Support (https://console.aws.amazon.com/support/)
- **Application Code**: GitHub Issues
- **Deployment Scripts**: GitHub Issues

## Additional Resources

- [AWS CloudFormation Documentation](https://docs.aws.amazon.com/cloudformation/)
- [AWS CLI Documentation](https://docs.aws.amazon.com/cli/)
- [TypeScript Documentation](https://www.typescriptlang.org/)
- [Webpack Documentation](https://webpack.js.org/)
