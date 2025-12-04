# DBI Backend

A GraphQL-based backend application built with NestJS for managing evaluation forms, answers, reviews, and user authentication.

## Features

- **GraphQL API** - Full GraphQL implementation with Apollo Server
- **Authentication** - JWT-based authentication with role-based access control
- **Evaluation System** - Create and manage evaluation forms with questions, sections, and dependencies
- **Answer Management** - Submit and track answers to evaluation forms
- **Review System** - Manual and automatic review capabilities
- **User Management** - User registration, profile management, and password reset
- **Dashboard** - Statistics and overview of evaluations, submissions, and reviews

## Tech Stack

- **Framework**: NestJS
- **GraphQL**: Apollo Server with GraphQL
- **Database**: PostgreSQL with TypeORM
- **Authentication**: JWT with Passport
- **Language**: TypeScript
- **Package Manager**: pnpm

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v20 or higher)
- **pnpm** (v8 or higher) - Install with `npm install -g pnpm`
- **PostgreSQL** (v12 or higher)
- **Docker** (optional, for containerized deployment)

## Development Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd dbibackend
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Environment Variables Setup

Create a `.env` file in the root directory based on `.env.example`:

```bash
cp .env.example .env
```

Edit the `.env` file with your configuration:

```env
# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=your_password
DATABASE_NAME=dbibackend

# JWT Configuration
JWT_SECRET=your_secret_key_here_change_in_production
JWT_EXPIRES_IN=7d

# Server Configuration
PORT=3000

# Email Backend Configuration
EMAIL_BACKEND_URL=http://localhost:3001/send
```

#### Required Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `DATABASE_HOST` | PostgreSQL host address | Yes | - |
| `DATABASE_PORT` | PostgreSQL port | Yes | - |
| `DATABASE_USERNAME` | PostgreSQL username | Yes | - |
| `DATABASE_PASSWORD` | PostgreSQL password | Yes | - |
| `DATABASE_NAME` | PostgreSQL database name | Yes | - |
| `JWT_SECRET` | Secret key for JWT token signing | Yes | - |
| `JWT_EXPIRES_IN` | JWT token expiration time | No | `7d` |
| `PORT` | Server port | No | `3000` |
| `EMAIL_BACKEND_URL` | Email service endpoint URL | Yes | - |

**Important Notes:**
- Change `JWT_SECRET` to a strong, random string in production
- Ensure your PostgreSQL database is running and accessible
- The `EMAIL_BACKEND_URL` should point to a valid email service endpoint

### 4. Database Setup

Make sure PostgreSQL is running and create the database:

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE dbibackend;

# Exit psql
\q
```

The application uses TypeORM with `synchronize: true` in development, which will automatically create tables based on your entities.

**⚠️ Warning**: Set `synchronize: false` in production and use migrations instead.

### 5. Run the Application

```bash
# Development mode (with hot-reload)
pnpm run start:dev

# Production mode
pnpm run start:prod

# Debug mode
pnpm run start:debug
```

The GraphQL playground will be available at `http://localhost:3000/graphql` (if enabled in your configuration).

## Production Deployment

### Docker Deployment

The application includes a multi-stage Dockerfile for optimized production builds.

#### Using Pre-built Image

The application is available as a Docker image:

```bash
docker pull genoyves/dbibackend:latest
```

#### Running with Docker

1. **Create a `.env` file** with your production environment variables:

```env
DATABASE_HOST=your_production_db_host
DATABASE_PORT=5432
DATABASE_USERNAME=your_db_user
DATABASE_PASSWORD=your_db_password
DATABASE_NAME=your_db_name
JWT_SECRET=your_strong_secret_key_here
JWT_EXPIRES_IN=7d
PORT=3000
EMAIL_BACKEND_URL=https://your-email-service.com/api/email/send-simple
```

2. **Run the container**:

```bash
docker run -d \
  --name dbibackend \
  -p 3000:3000 \
  --env-file .env \
  genoyves/dbibackend:latest
```

#### Building from Source

If you want to build the Docker image yourself:

```bash
# Build the image
docker build -t dbibackend:latest .

# Run the container
docker run -d \
  --name dbibackend \
  -p 3000:3000 \
  --env-file .env \
  dbibackend:latest
```

### Environment Variables in Production

When deploying to production, ensure:

1. **Strong JWT Secret**: Use a cryptographically secure random string
   ```bash
   # Generate a secure secret
   openssl rand -base64 32
   ```

2. **Database Security**: 
   - Use strong database credentials
   - Ensure database is not publicly accessible
   - Use SSL/TLS connections if possible

3. **Email Service**: Configure a production-ready email service endpoint

4. **Port Configuration**: Set the `PORT` environment variable according to your deployment platform

5. **TypeORM Synchronize**: Ensure `synchronize` is set to `false` in production and use migrations

### Deployment Platforms

#### Docker Compose (Recommended for Simple Deployments)

Create a `docker-compose.yml`:

```yaml
version: '3.8'

services:
  app:
    image: genoyves/dbibackend:latest
    ports:
      - "3000:3000"
    env_file:
      - .env
    depends_on:
      - postgres
    restart: unless-stopped

  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: ${DATABASE_USERNAME}
      POSTGRES_PASSWORD: ${DATABASE_PASSWORD}
      POSTGRES_DB: ${DATABASE_NAME}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

volumes:
  postgres_data:
```

Run with:
```bash
docker-compose up -d
```

#### Cloud Platforms

For cloud deployments (AWS, Google Cloud, Azure, etc.):

1. Set environment variables in your platform's configuration
2. Ensure your database is accessible from the deployment environment
3. Configure health checks on port 3000
4. Set up proper logging and monitoring

## Testing

```bash
# Unit tests
pnpm run test

# E2E tests
pnpm run test:e2e

# Test coverage
pnpm run test:cov

# Watch mode
pnpm run test:watch
```

## GraphQL Schema

The GraphQL schema is automatically generated and available at:
- Schema file: `src/schema.gql`
- Introspection: Available via GraphQL introspection queries

See `GRAPHQL_EXAMPLES.md` for example queries and mutations.

## Project Structure

```
src/
├── answer/          # Answer module (submissions)
├── auth/            # Authentication & authorization
├── dashboard/       # Dashboard statistics
├── evaluation/      # Evaluation forms management
├── review/          # Review system
├── user/            # User management
├── app.module.ts    # Root module
└── main.ts          # Application entry point
```

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm run build` | Build the application |
| `pnpm run start` | Start the application |
| `pnpm run start:dev` | Start in development mode with hot-reload |
| `pnpm run start:prod` | Start in production mode |
| `pnpm run start:debug` | Start in debug mode |
| `pnpm run lint` | Run ESLint |
| `pnpm run format` | Format code with Prettier |
| `pnpm run test` | Run unit tests |
| `pnpm run test:e2e` | Run end-to-end tests |
| `pnpm run test:cov` | Run tests with coverage |

## Troubleshooting

### Database Connection Issues

- Verify PostgreSQL is running: `pg_isready`
- Check database credentials in `.env`
- Ensure database exists: `psql -U postgres -l`

### Port Already in Use

- Change `PORT` in `.env` to a different port
- Or kill the process using port 3000: `lsof -ti:3000 | xargs kill`

### JWT Secret Error

- Ensure `JWT_SECRET` is set in `.env`
- Use a strong, random string for production

## License

This project is private and proprietary.
