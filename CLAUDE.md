# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- `npm run dev` - Start development server with hot-reload (uses nodemon + ts-node)
- `npm run dev:debug` - Start development server with debugger on port 9229
- `npm run build` - Compile TypeScript to JavaScript (includes clean step)
- `npm run build:clean` - Clean and rebuild everything
- `npm run build:watch` - Compile in watch mode
- `npm run type-check` - Check types without generating files
- `npm run type-check:watch` - Type checking in watch mode
- `npm start` - Start compiled production server
- `npm run clean` - Remove dist directory

**Note**: Linting is not configured yet (`npm run lint` outputs placeholder message). Tests are not configured (`npm test` exits with error).

## Architecture Overview

This is a **Node.js + TypeScript Express API** for webhook processing and document management with MongoDB integration.

### Key Architecture Patterns

**Controller → Service → Model Pattern**:
- **Controllers** (`src/controller/`): Handle HTTP requests/responses
- **Services** (`src/services/`): Contain business logic  
- **Models** (`src/models/`): Define MongoDB schemas with Mongoose
- **Config** (`src/config/`): Infrastructure configuration (database, security)

### Core Components

**Main Application** (`src/main/`):
- `server.ts`: Main server setup with middleware, security (Helmet, CORS), and startup logic
- `routes.ts`: Route definitions and controller instantiation

**Path Mapping Configured**:
- `@/*` → `src/*`
- `@config/*` → `src/config/*`
- `@controllers/*` → `src/controller/*`
- `@models/*` → `src/models/*`
- `@services/*` → `src/services/*`
- `@main/*` → `src/main/*`

### Key Features

1. **Document Management**: CRUD operations for documents stored in MongoDB
2. **Webhook Processing**: Receives webhooks, normalizes data, and forwards to Google Tag Manager
3. **Google Sheets Integration**: Receives JSON via HTTP and forwards to Google Sheets via Apps Script
4. **Config Debug System**: Manages debug configurations for development
5. **Security**: Token-based authentication, Helmet for security headers, CORS configuration, rate limiting, request logging

### Authentication & Security

- **Token Authentication**: All endpoints except `/api/health` require `API_TOKEN`
- **Token Sources**: Authorization header (`Bearer <token>`), query parameter (`?token=`), or request body
- **Rate Limiting** (configurado para alto volume e-commerce):
  - `/api/health`: 60 req/min (K8s health checks)
  - API endpoints: 30,000 req/15min (~2,000 req/min)
  - Webhooks: 10,000 req/5min (~2,000 req/min)
  - Configurável via environment variables
- **Public Endpoints**: Only `/api/health` for Kubernetes health checks

### MongoDB Integration

Uses Mongoose with:
- Singleton DatabaseConfig pattern for connection management
- Document model with `documentId` as unique identifier
- Automatic timestamps (createdAt, updatedAt)

### Environment Variables Required

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/wa-havan
COLLECTION_NAME=documents

# External Services
GTM_SERVE_URL=https://www.googletagmanager.com/datacollect
GOOGLE_SHEETS_URL=https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec

# Security (REQUIRED)
API_TOKEN=your-secure-api-token-here

# Optional Security
FRONTEND_URL=https://yourfrontend.com
ALLOWED_ORIGINS=https://app.example.com,https://admin.example.com
TRUSTED_PROXIES=10.0.0.0/8,172.16.0.0/12

# Rate Limiting (optional - optimized for high-volume e-commerce)
API_RATE_LIMIT_WINDOW_MS=900000
API_RATE_LIMIT_MAX=30000
WEBHOOK_RATE_LIMIT_WINDOW_MS=300000  
WEBHOOK_RATE_LIMIT_MAX=10000
```

**IMPORTANT**: `API_TOKEN` is required for API access. Only `/api/health` is public (for K8s health checks).

### Google Sheets Integration

The API can receive JSON data via HTTP POST and forward it to Google Sheets via Google Apps Script.

**Endpoint**: `POST /api/google-sheets`

**Authentication**: Requires `API_TOKEN`

**Request Body Example**:
```json
{
  "user_id": "12345",
  "event_name": "purchase",
  "item_id": "prod_abc",
  "quantity": 2,
  "price": 99.90
}
```

**How it works**:
1. Receives JSON data in the request body
2. Validates that data is present
3. Constructs query string from JSON fields
4. Sends POST request to Google Apps Script URL with parameters in the URL
5. Returns success/error response

**Configuration**:
- Set `GOOGLE_SHEETS_URL` environment variable with your Google Apps Script web app URL
- The service will append all JSON fields as query parameters
- Example: `?user_id=12345&event_name=purchase&item_id=prod_abc&quantity=2`

**Google Apps Script Setup**:
Your Apps Script should handle POST requests with query parameters in the URL (doPost function) and append data to your sheet.

### TypeScript Configuration

- Target: ES2022 with strict typing enabled
- Incremental compilation for faster builds
- Source maps enabled for debugging
- Path mapping for clean imports
- Output to `dist/` directory

### Docker & CI/CD

- Multi-stage Dockerfile (builder + runner) using Node.js 22 Alpine
- GitHub Actions CI pipeline builds and pushes to GitHub Container Registry
- Automated builds on `main` and `develop` branches