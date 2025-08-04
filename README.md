# Scalable Express.js Backend

A state-of-the-art scalable backend with Express.js featuring JWT authentication, Azure PostgreSQL, Redis caching, and comprehensive security measures.

## 🚀 Features

### Authentication & Security

- JWT-based authentication with access tokens (15min) and refresh tokens (7 days)
- Password hashing with bcrypt (configurable rounds)
- Rate limiting on auth endpoints and API routes
- Security headers with Helmet.js
- Input validation with express-validator
- Role-based access control (RBAC)

### Database & Caching

- Azure PostgreSQL integration with connection pooling
- Redis caching for session management and performance
- Database migrations and cleanup scripts
- Proper indexing for optimal query performance

### Architecture & Scalability

- Modular structure with separation of concerns
- Service layer architecture for business logic
- Middleware-based authentication
- Error handling with detailed logging
- Docker containerization ready
- Nginx reverse proxy configuration

### Development & Operations

- Winston logging with file rotation
- Health check endpoints
- Environment-based configuration
- Jest testing framework setup
- Docker Compose for local development

## 📁 Project Structure

```
├── src/
│   ├── config/         # Database & Redis configuration
│   ├── models/         # Data models (User, RefreshToken)
│   ├── services/       # Business logic (AuthService)
│   ├── middleware/     # Authentication & error handling
│   ├── routes/         # API routes
│   └── utils/          # Utilities (logger)
├── scripts/            # Migration & cleanup scripts
├── tests/              # Test suites
└── logs/              # Application logs
```

## 🔧 Setup Instructions

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment:**

   - Copy the `.env` template and fill in your Azure PostgreSQL credentials
   - Set strong JWT secrets (256-bit recommended)

3. **Run database migrations:**

   ```bash
   npm run migrate
   ```

4. **Start development server:**
   ```bash
   npm run dev
   ```

## 🔐 API Endpoints

### Authentication

- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh` - Refresh tokens
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/auth/me` - Get current user

### User Management

- `GET /api/v1/users` - List users (admin only)
- `GET /api/v1/users/:id` - Get user by ID
- `PUT /api/v1/users/:id` - Update user profile
- `DELETE /api/v1/users/:id` - Delete user (admin only)

### Protected Routes

- `GET /api/v1/protected/profile` - Protected user profile
- `GET /api/v1/protected/admin` - Admin-only route
- `GET /api/v1/protected/dashboard` - Multi-role dashboard

## 🛡️ Security Features

- Password complexity requirements
- JWT token rotation
- Session management with Redis
- SQL injection prevention
- XSS protection
- CSRF protection
- Rate limiting by IP
- Secure headers

## 🐳 Docker Deployment

1. **Build and run with Docker Compose:**

   ```bash
   docker-compose up -d
   ```

2. **Access the application:**
   - API: http://localhost:3000
   - Health check: http://localhost:3000/health

## 🧪 Testing

Run the test suite:

```bash
npm test
```

## 📝 Environment Variables

See `.env` file for all configuration options including:

- Database connection settings
- JWT secrets and expiry times
- Redis configuration
- Rate limiting settings
- Security configurations

## 🔄 Maintenance

### Database Cleanup

Run the cleanup script to remove expired tokens:

```bash
node scripts/cleanup.js
```

### Logs

Application logs are stored in the `logs/` directory with automatic rotation.

## 📈 Performance

- Connection pooling for database efficiency
- Redis caching for session management
- Compression middleware for response optimization
- Rate limiting to prevent abuse
- Proper indexing for database queries

## 🛠️ Development

- Hot reload with nodemon
- Comprehensive error handling
- Structured logging with Winston
- Input validation with express-validator
- Code organization following MVC pattern
