# TypeScript SPA with AWS Deployment

A modern TypeScript single-page application (SPA) with full CRUD functionality, deployed on AWS using infrastructure as code (CloudFormation StackSets).

## Features

### Application Features
- ✅ TypeScript with strict type checking
- ✅ Modern build tools (Webpack, Babel)
- ✅ ESLint for code quality
- ✅ CRUD operations for items
- ✅ RESTful API integration
- ✅ Responsive UI design
- ✅ Error handling and loading states
- ✅ Jest for unit testing

### AWS Infrastructure
- ✅ VPC with public/private subnets
- ✅ API Gateway for RESTful API
- ✅ Lambda functions for serverless compute
- ✅ DynamoDB for NoSQL data storage
- ✅ CloudFront for global CDN
- ✅ S3 for static website hosting
- ✅ Security Groups and NACLs
- ✅ VPN Gateway for secure access
- ✅ CloudWatch for logging and monitoring
- ✅ X-Ray for distributed tracing

## Project Structure

```
.
├── src/                      # Source code
│   ├── api/                  # API client
│   │   └── ApiClient.ts
│   ├── models/               # TypeScript interfaces
│   │   └── Item.ts
│   ├── services/             # Business logic
│   │   └── ItemService.ts
│   ├── utils/                # Utility functions
│   │   └── dom.ts
│   ├── index.html            # HTML template
│   ├── index.ts              # Application entry point
│   └── styles.css            # Styles
├── aws/                      # AWS infrastructure
│   ├── cloudformation/       # CloudFormation templates
│   │   ├── 00-stackset.yml   # StackSet configuration
│   │   ├── 01-network.yml    # VPC, subnets, security
│   │   ├── 02-api-gateway.yml # API Gateway, Lambda, DynamoDB
│   │   └── 03-cloudfront.yml # CloudFront, S3
│   ├── config/               # Configuration documentation
│   └── deploy.sh             # Deployment script
├── package.json              # Dependencies and scripts
├── tsconfig.json             # TypeScript configuration
├── webpack.config.js         # Webpack configuration
├── jest.config.js            # Jest configuration
└── .eslintrc.json            # ESLint configuration
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- AWS CLI configured with appropriate credentials
- AWS account with permissions to create resources

### Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run development server:
   ```bash
   npm run dev
   ```
   The app will be available at http://localhost:3000

3. Build for production:
   ```bash
   npm run build
   ```

### Code Quality

Run linter:
```bash
npm run lint
```

Fix linting issues:
```bash
npm run lint:fix
```

Type checking:
```bash
npm run type-check
```

Run tests:
```bash
npm test
```

## AWS Deployment

### Quick Deploy

1. Make the deployment script executable:
   ```bash
   chmod +x aws/deploy.sh
   ```

2. Deploy to AWS:
   ```bash
   ./aws/deploy.sh production us-east-1
   ```

The script will:
- Create all necessary AWS resources
- Build the application
- Upload to S3
- Configure CloudFront
- Display the website URL

### Manual Deployment

For detailed deployment instructions, see [aws/config/README.md](aws/config/README.md).

### Multi-Region Deployment

The infrastructure supports deployment across multiple regions using AWS StackSets. See the AWS configuration README for details.

## Architecture

### Frontend Architecture

```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ CloudFront  │ (CDN, HTTPS, Caching)
└──────┬──────┘
       │
       ▼
┌─────────────┐
│     S3      │ (Static hosting)
└─────────────┘
```

### Backend Architecture

```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ API Gateway │ (REST API)
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Lambda    │ (Business logic)
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  DynamoDB   │ (Data storage)
└─────────────┘
```

### Network Architecture

```
┌──────────────────────────────────────┐
│              VPC                      │
│  ┌────────────────────────────────┐  │
│  │      Public Subnets            │  │
│  │  ┌──────┐      ┌──────┐        │  │
│  │  │ ALB  │      │ NAT  │        │  │
│  │  └──────┘      └──────┘        │  │
│  └────────────────────────────────┘  │
│  ┌────────────────────────────────┐  │
│  │      Private Subnets           │  │
│  │  ┌──────┐      ┌──────┐        │  │
│  │  │Lambda│      │  RDS │        │  │
│  │  └──────┘      └──────┘        │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

## API Endpoints

- `GET /items` - List all items
- `GET /items/{id}` - Get a specific item
- `POST /items` - Create a new item
- `PUT /items/{id}` - Update an item
- `DELETE /items/{id}` - Delete an item

## Security

### Application Security
- Strict TypeScript for type safety
- Input validation
- XSS protection through DOM escaping
- HTTPS only

### Infrastructure Security
- VPC isolation
- Security Groups with least privilege
- Network ACLs
- Encryption at rest (S3, DynamoDB)
- Encryption in transit (HTTPS)
- CloudFront with Origin Access Identity
- WAF integration ready
- VPN gateway for secure remote access

## Monitoring

### CloudWatch Metrics
- API Gateway request count and errors
- Lambda invocations and errors
- DynamoDB read/write capacity
- CloudFront requests and error rates

### CloudWatch Logs
- API Gateway access logs
- Lambda execution logs
- CloudFront access logs

### X-Ray Tracing
- End-to-end request tracing
- Performance bottleneck identification

## Cost Estimation

Estimated monthly costs for moderate usage (assuming 100K requests/month):

- API Gateway: ~$3.50
- Lambda: ~$0.20
- DynamoDB: ~$1.25 (on-demand)
- CloudFront: ~$1.00
- S3: ~$0.50
- CloudWatch: ~$0.50
- VPN Gateway: ~$36.00 (if active)
- **Total: ~$7-43/month** (depending on VPN usage)

## Best Practices Implemented

1. **TypeScript Configuration**
   - Strict mode enabled
   - No implicit any
   - Unused variable checks

2. **Build Optimization**
   - Code splitting
   - Tree shaking
   - Minification
   - Content hashing for cache busting

3. **Security**
   - HTTPS enforcement
   - Security headers
   - CORS configuration
   - Input validation

4. **Infrastructure as Code**
   - Version controlled CloudFormation
   - Parameterized templates
   - Stack outputs for cross-stack references

5. **Monitoring**
   - CloudWatch logs
   - CloudWatch alarms
   - X-Ray tracing

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT

## Support

For issues and questions, please open an issue in the repository.
