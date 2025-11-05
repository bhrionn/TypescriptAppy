# Architecture Documentation

## Overview

This document describes the architecture of the TypeScript SPA application deployed on AWS infrastructure.

## System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          End User                                │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Amazon CloudFront (CDN)                       │
│  - HTTPS Termination                                             │
│  - Global Edge Locations                                         │
│  - DDoS Protection                                               │
│  - Origin Access Identity                                        │
└────────────┬────────────────────────────┬────────────────────────┘
             │                            │
             ▼                            ▼
┌────────────────────────┐   ┌────────────────────────────────────┐
│   S3 Bucket (Static)   │   │     API Gateway (REST API)         │
│   - index.html         │   │   - /items (GET, POST)              │
│   - bundle.js          │   │   - /items/{id} (GET, PUT, DELETE) │
│   - styles, assets     │   │   - CORS enabled                    │
└────────────────────────┘   └────────────┬───────────────────────┘
                                          │
                                          ▼
                             ┌────────────────────────────────────┐
                             │      AWS Lambda Functions          │
                             │   - GetItems                        │
                             │   - CreateItem                      │
                             │   - UpdateItem                      │
                             │   - DeleteItem                      │
                             └────────────┬───────────────────────┘
                                          │
                                          ▼
                             ┌────────────────────────────────────┐
                             │     Amazon DynamoDB                 │
                             │   - Items Table                     │
                             │   - On-Demand Billing               │
                             │   - Point-in-Time Recovery          │
                             └────────────────────────────────────┘
```

## Network Architecture

### VPC Configuration

```
┌──────────────────────────────────────────────────────────────────┐
│                           VPC (10.0.0.0/16)                       │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │              Availability Zone A (us-east-1a)               │  │
│  │                                                             │  │
│  │  ┌─────────────────────┐    ┌────────────────────────┐     │  │
│  │  │  Public Subnet      │    │  Private Subnet        │     │  │
│  │  │  10.0.1.0/24        │    │  10.0.10.0/24          │     │  │
│  │  │                     │    │                        │     │  │
│  │  │  - NAT Gateway      │    │  - Lambda (optional)   │     │  │
│  │  │  - ALB (optional)   │    │  - RDS (future)        │     │  │
│  │  └─────────────────────┘    └────────────────────────┘     │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │              Availability Zone B (us-east-1b)               │  │
│  │                                                             │  │
│  │  ┌─────────────────────┐    ┌────────────────────────┐     │  │
│  │  │  Public Subnet      │    │  Private Subnet        │     │  │
│  │  │  10.0.2.0/24        │    │  10.0.11.0/24          │     │  │
│  │  │                     │    │                        │     │  │
│  │  │  - NAT Gateway      │    │  - Lambda (optional)   │     │  │
│  │  │  - ALB (optional)   │    │  - RDS (future)        │     │  │
│  │  └─────────────────────┘    └────────────────────────┘     │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │                    Internet Gateway                          │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │                      VPN Gateway                             │  │
│  └────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

### Security Groups

#### ALB Security Group
- **Inbound**: HTTP (80) and HTTPS (443) from 0.0.0.0/0
- **Outbound**: All traffic

#### Application Security Group
- **Inbound**: HTTP (80) and HTTPS (443) from ALB Security Group only
- **Outbound**: All traffic

### Network ACLs

#### Public Subnet NACL
- **Inbound**: Allow all
- **Outbound**: Allow all

#### Private Subnet NACL
- **Inbound**: Allow all
- **Outbound**: Allow all

## Component Details

### Frontend (SPA)

**Technology Stack:**
- TypeScript 5.x
- Webpack 5.x
- CSS3
- HTML5

**Key Features:**
- Client-side routing (single page)
- CRUD operations interface
- Error handling and loading states
- Responsive design
- Type-safe with TypeScript

**Build Process:**
1. TypeScript compilation
2. Webpack bundling
3. Code minification
4. Source map generation
5. Cache busting (content hashing)

### API Layer

**API Gateway Configuration:**
- Type: REST API
- Stage: v1
- CORS enabled
- Throttling: Default AWS limits
- Caching: Not enabled (can be added)

**Endpoints:**

| Method | Path | Lambda Function | Description |
|--------|------|-----------------|-------------|
| GET | /items | GetItems | List all items |
| GET | /items/{id} | GetItem | Get single item |
| POST | /items | CreateItem | Create new item |
| PUT | /items/{id} | UpdateItem | Update item |
| DELETE | /items/{id} | DeleteItem | Delete item |

### Compute Layer (Lambda)

**Function Specifications:**
- Runtime: Node.js 18.x
- Memory: 256 MB
- Timeout: 30 seconds
- Concurrency: Default (1000)
- Tracing: X-Ray enabled

**Environment Variables:**
- TABLE_NAME: DynamoDB table name
- ENVIRONMENT: Deployment environment

**IAM Permissions:**
- DynamoDB read/write
- CloudWatch Logs
- X-Ray tracing

### Data Layer

**DynamoDB Table:**
- Name: `{environment}-items`
- Billing: On-Demand
- Partition Key: `id` (String)
- Attributes:
  - id: String (UUID)
  - name: String
  - description: String
  - createdAt: ISO 8601 timestamp
  - updatedAt: ISO 8601 timestamp

**Features:**
- Point-in-Time Recovery enabled
- Server-Side Encryption enabled
- DynamoDB Streams enabled
- Backup: Automated

### Content Delivery

**CloudFront Configuration:**
- Price Class: 100 (US, Canada, Europe)
- HTTP Version: HTTP/2 and HTTP/3
- IPv6: Enabled
- Default Root Object: index.html
- Viewer Protocol: Redirect HTTP to HTTPS

**Cache Behavior:**
- Min TTL: 0
- Default TTL: 86400 (24 hours)
- Max TTL: 31536000 (1 year)
- Compression: Enabled

**Security Headers:**
- Strict-Transport-Security
- Content-Type-Options
- X-Frame-Options: DENY
- X-XSS-Protection
- Referrer-Policy

### Storage

**S3 Buckets:**

1. **Website Bucket**
   - Purpose: Static website hosting
   - Versioning: Enabled
   - Encryption: AES-256
   - Public Access: Blocked (CloudFront OAI only)

2. **Logs Bucket**
   - Purpose: CloudFront access logs
   - Lifecycle: Delete after 90 days
   - Encryption: AES-256
   - Public Access: Blocked

## Data Flow

### Read Operation (GET /items)

```
User Browser
    │
    ▼
CloudFront (cache check)
    │
    ├─ Cache HIT → Return cached response
    │
    └─ Cache MISS
        │
        ▼
    S3 Bucket (static content)
        │
        ▼
    Browser executes JavaScript
        │
        ▼
    API Gateway (/items)
        │
        ▼
    Lambda (GetItems)
        │
        ▼
    DynamoDB (Scan operation)
        │
        ▼
    Response to User
```

### Write Operation (POST /items)

```
User Browser
    │
    ▼
API Gateway (/items)
    │
    ▼
Lambda (CreateItem)
    │
    ├─ Generate UUID
    ├─ Add timestamps
    └─ Validate input
        │
        ▼
    DynamoDB (PutItem)
        │
        ▼
    Response to User
```

## Monitoring and Logging

### CloudWatch Logs

**Log Groups:**
- `/aws/lambda/{environment}-get-items`
- `/aws/lambda/{environment}-create-item`
- `/aws/lambda/{environment}-update-item`
- `/aws/lambda/{environment}-delete-item`
- `/aws/apigateway/{environment}-crud-api`

**Retention:** 30 days

### CloudWatch Metrics

**Custom Metrics:**
- API request count
- Lambda invocations
- Lambda errors
- DynamoDB operations
- CloudFront requests

**Alarms:**
- CloudFront 4xx error rate > 5%
- CloudFront 5xx error rate > 1%
- Lambda errors
- API Gateway 5xx errors

### X-Ray Tracing

- Enabled for all Lambda functions
- Service map available
- Trace analysis for performance

## Security

### Encryption

**At Rest:**
- S3: AES-256
- DynamoDB: AWS managed keys
- Lambda environment variables: AWS managed keys

**In Transit:**
- CloudFront: TLS 1.2+
- API Gateway: TLS 1.2+
- Internal AWS services: TLS

### Authentication & Authorization

**Current:**
- No authentication (public API)
- CORS configured for browser security

**Future Enhancements:**
- API Gateway API Keys
- AWS Cognito integration
- IAM authentication
- JWT tokens

### Network Security

**Layers:**
1. CloudFront (DDoS protection)
2. Security Groups (stateful firewall)
3. Network ACLs (stateless firewall)
4. VPC isolation

## Scalability

### Horizontal Scaling

- **CloudFront**: Global edge locations
- **API Gateway**: Auto-scales
- **Lambda**: Concurrent executions (up to 1000)
- **DynamoDB**: On-demand scaling

### Vertical Scaling

- **Lambda**: Memory can be increased (128MB - 10GB)
- **DynamoDB**: Switch to provisioned capacity

### Performance Optimizations

1. CloudFront caching
2. Lambda function warming (if needed)
3. DynamoDB caching (DAX - future)
4. Webpack code splitting
5. Asset compression

## Disaster Recovery

### Backup Strategy

- **S3**: Versioning enabled
- **DynamoDB**: Point-in-Time Recovery (35 days)
- **CloudFormation**: Infrastructure as Code

### Recovery Time Objective (RTO)

- **Frontend**: < 5 minutes (CloudFront cache invalidation)
- **API**: < 10 minutes (CloudFormation stack update)
- **Data**: < 30 minutes (DynamoDB restore)

### Recovery Point Objective (RPO)

- **Frontend**: Last deployment
- **API**: Last deployment
- **Data**: 5 seconds (DynamoDB continuous backup)

## Cost Optimization

### Current Optimizations

1. **DynamoDB On-Demand**: Pay only for what you use
2. **Lambda**: No idle costs
3. **CloudFront**: PriceClass_100 (cheapest regions)
4. **S3 Lifecycle**: Auto-delete old versions

### Future Optimizations

1. Reserved capacity for DynamoDB (if usage is predictable)
2. Lambda provisioned concurrency (only if needed)
3. CloudFront Reserved Capacity
4. S3 Intelligent-Tiering

## Maintenance

### Regular Tasks

- Review CloudWatch logs weekly
- Check AWS Service Health Dashboard
- Update Lambda runtime versions
- Rotate credentials quarterly
- Review IAM permissions
- Update dependencies

### Automated Tasks

- CloudFormation drift detection
- AWS Config compliance checks
- Security Hub findings
- Cost anomaly detection

## Future Enhancements

### Planned Features

1. **Authentication**: AWS Cognito integration
2. **Database**: Add RDS for relational data
3. **Caching**: Redis/ElastiCache
4. **Search**: Elasticsearch
5. **File Upload**: S3 pre-signed URLs
6. **WebSocket**: Real-time updates
7. **CI/CD**: GitHub Actions/CodePipeline
8. **WAF**: Web Application Firewall rules
9. **Custom Domain**: Route 53 + ACM certificate

### Architecture Evolution

```
Current: Serverless (Lambda + DynamoDB)
    │
    ▼
Phase 2: Add caching layer (ElastiCache)
    │
    ▼
Phase 3: Add relational database (RDS)
    │
    ▼
Phase 4: Microservices (ECS/EKS)
```

## Conclusion

This architecture provides a scalable, secure, and cost-effective solution for a TypeScript SPA application using AWS best practices and modern serverless technologies.
