# AWS Deployment Configuration

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```bash
# AWS Configuration
AWS_REGION=us-east-1
AWS_PROFILE=default

# Application Configuration
ENVIRONMENT=production
API_BASE_URL=https://api.example.com

# Optional: Custom Domain
DOMAIN_NAME=
```

## Deployment Steps

### Prerequisites

1. Install AWS CLI: https://aws.amazon.com/cli/
2. Configure AWS credentials:
   ```bash
   aws configure
   ```

### Deploy Infrastructure

1. Make the deployment script executable:
   ```bash
   chmod +x aws/deploy.sh
   ```

2. Run the deployment:
   ```bash
   ./aws/deploy.sh production us-east-1
   ```

### Deploy to Multiple Regions

To deploy using StackSets across multiple regions:

```bash
# First deploy the StackSet configuration
aws cloudformation deploy \
  --template-file aws/cloudformation/00-stackset.yml \
  --stack-name production-stackset \
  --parameter-overrides Environment=production \
  --capabilities CAPABILITY_NAMED_IAM

# Then create stack instances in target regions
aws cloudformation create-stack-instances \
  --stack-set-name production-network-stackset \
  --accounts YOUR_ACCOUNT_ID \
  --regions us-east-1 us-west-2 eu-west-1
```

## Stack Components

### 00-stackset.yml
- StackSet configuration for multi-region deployment
- Deployment bucket for artifacts
- IAM roles for StackSet management

### 01-network.yml
- VPC with public and private subnets
- NAT Gateways for outbound internet access
- VPN Gateway for secure connectivity
- Security Groups for ALB and applications
- Network ACLs for additional security
- Internet Gateway

### 02-api-gateway.yml
- API Gateway REST API
- Lambda functions for CRUD operations
- DynamoDB table for data storage
- CloudWatch log groups for logging
- IAM roles and permissions

### 03-cloudfront.yml
- CloudFront distribution for global content delivery
- S3 bucket for static website hosting
- Origin Access Identity for secure S3 access
- CloudWatch alarms for monitoring
- Security headers configuration

## Security Features

1. **Network Security**
   - VPC isolation
   - Public/private subnet segmentation
   - Security groups with least privilege
   - Network ACLs for additional layer
   - VPN gateway for secure remote access

2. **Application Security**
   - HTTPS only (redirect HTTP to HTTPS)
   - CloudFront with OAI for S3 access
   - IAM roles with minimal permissions
   - Encryption at rest (S3, DynamoDB)
   - Security headers (HSTS, CSP, etc.)

3. **API Security**
   - CORS configuration
   - API Gateway throttling
   - Lambda execution in VPC (optional)
   - CloudWatch logging for audit

## Monitoring and Logging

### CloudWatch Logs
- API Gateway access logs
- Lambda function logs
- CloudFront access logs

### CloudWatch Alarms
- CloudFront 4xx/5xx error rates
- API Gateway errors
- Lambda errors and throttling

### X-Ray Tracing
- Enabled for Lambda functions
- API Gateway integration

## Cost Optimization

1. **DynamoDB**: Using on-demand billing
2. **CloudFront**: PriceClass_100 (US, Canada, Europe)
3. **Lambda**: 30-second timeout, appropriate memory
4. **Logs**: 30-day retention period
5. **S3**: Lifecycle policies for old versions

## Rollback

To rollback a deployment:

```bash
# Delete the stacks in reverse order
aws cloudformation delete-stack --stack-name production-typescript-spa-cloudfront
aws cloudformation delete-stack --stack-name production-typescript-spa-api
aws cloudformation delete-stack --stack-name production-typescript-spa-network
```

## Maintenance

### Update Lambda Functions

Lambda functions are defined inline in the CloudFormation template. For production use, consider:

1. Creating separate deployment packages
2. Using Lambda layers for dependencies
3. Implementing CI/CD pipeline

### Update CloudFront Distribution

After uploading new files to S3:

```bash
aws cloudfront create-invalidation \
  --distribution-id YOUR_DIST_ID \
  --paths "/*"
```

## Troubleshooting

### Stack Creation Failed

Check CloudFormation events:
```bash
aws cloudformation describe-stack-events \
  --stack-name STACK_NAME \
  --max-items 20
```

### API Gateway Issues

Check CloudWatch Logs:
```bash
aws logs tail /aws/lambda/FUNCTION_NAME --follow
```

### CloudFront Issues

Check distribution status:
```bash
aws cloudfront get-distribution --id DIST_ID
```
