# Configuration Guide

## Quick Start

### 1. Environment Setup

Update the `.env` file with your actual database and service credentials:

```env
# Database Configuration (Azure PostgreSQL)
DB_HOST=your-azure-postgres-server.postgres.database.azure.com
DB_PORT=5432
DB_NAME=your_database_name
DB_USER=your_username@your-azure-postgres-server
DB_PASSWORD=your_secure_password
DB_SSL=true

# JWT Configuration - Generate secure 256-bit secrets
JWT_ACCESS_SECRET=your-super-secure-access-token-secret-256-bits-long
JWT_REFRESH_SECRET=your-super-secure-refresh-token-secret-256-bits-long

# Redis Configuration
REDIS_URL=redis://localhost:6379
```

### 2. Generate JWT Secrets

Use Node.js to generate secure secrets:

```javascript
// Run this in Node.js REPL
require("crypto").randomBytes(64).toString("hex");
```

### 3. Database Setup

Run migrations to create the required tables:

```bash
npm run migrate
```

### 4. Start the Server

Development mode with hot reload:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

## Testing the API

### 1. Health Check

```bash
curl http://localhost:3000/health
```

### 2. Register a User

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!",
    "firstName": "John",
    "lastName": "Doe"
  }'
```

### 3. Login

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'
```

### 4. Access Protected Route

```bash
curl -X GET http://localhost:3000/api/v1/protected/profile \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## Production Deployment

### Docker Deployment

1. Update `docker-compose.yml` with your actual database credentials
2. Build and run:
   ```bash
   docker-compose up -d
   ```

### Manual Deployment

1. Set `NODE_ENV=production` in your environment
2. Configure your production database and Redis instances
3. Use a process manager like PM2:
   ```bash
   npm install -g pm2
   pm2 start server.js --name "express-api"
   ```

## Security Checklist

- [ ] Update all default credentials in `.env`
- [ ] Generate strong JWT secrets (256-bit)
- [ ] Configure CORS for your frontend domain
- [ ] Set up SSL/TLS certificates
- [ ] Configure rate limiting based on your needs
- [ ] Set up monitoring and logging
- [ ] Regular security updates

## Monitoring

### Logs Location

- Error logs: `logs/error.log`
- Combined logs: `logs/combined.log`

### Health Endpoints

- Health check: `GET /health`
- API status: `GET /api/v1/protected/profile` (requires auth)

## Maintenance

### Regular Tasks

1. Run token cleanup: `node scripts/cleanup.js`
2. Monitor log files for errors
3. Check database performance
4. Update dependencies regularly
