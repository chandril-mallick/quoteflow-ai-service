# Quote Management Backend

> Production-quality Quote Management API with AI Analysis integration via FastAPI.  
> Built with Node.js, TypeScript, Express, Prisma ORM, and SQLite.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Architecture](#architecture)
- [Folder Structure](#folder-structure)
- [Tech Stack](#tech-stack)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Running Locally](#running-locally)
- [API Endpoints](#api-endpoints)
- [Swagger Documentation](#swagger-documentation)
- [Postman Collection](#postman-collection)
- [Design Decisions](#design-decisions)
- [Completed Assignment](#completed-assignment)
- [Future Improvements](#future-improvements)

---

## Project Overview

This backend system manages quote requests for a business workflow. It provides:

- **CRUD operations** for quote requests with validation
- **Pagination & search** with configurable page sizes
- **Status management** with defined state transitions
- **AI-powered analysis** via an external FastAPI service
- **Robust error handling** with centralized error middleware
- **Request tracing** via UUID-based request IDs
- **API documentation** via Swagger/OpenAPI 3.0

---

## Architecture

The project follows **Clean Architecture** with clear separation of concerns:

```
Request → Controller → Service → Repository → Database
                         ↓
                    FastAPI Service
```

| Layer        | Responsibility                                  |
| ------------ | ----------------------------------------------- |
| Controller   | HTTP concerns — parse request, return response  |
| Service      | Business logic, external service orchestration  |
| Repository   | Database operations via Prisma (zero logic)     |
| Middleware   | Cross-cutting: logging, auth, validation, errors |
| Validator    | Input validation via Zod schemas                |

---

## Folder Structure

```
src/
├── config/                  # App configuration & database client
│   ├── index.ts             # Environment config (Zod-validated)
│   ├── database.ts          # Prisma client singleton
│   └── swagger.ts           # Swagger/OpenAPI configuration
│
├── controllers/             # HTTP request handlers
│   ├── quote.controller.ts
│   └── analysis.controller.ts
│
├── middleware/               # Express middleware
│   ├── error-handler.middleware.ts
│   ├── logger.middleware.ts
│   ├── request-id.middleware.ts
│   └── validate.middleware.ts
│
├── repositories/             # Data access layer
│   ├── quote.repository.ts
│   └── analysis.repository.ts
│
├── routes/                   # Route definitions with Swagger docs
│   ├── index.ts
│   └── quote.routes.ts
│
├── services/                 # Business logic layer
│   ├── quote.service.ts
│   └── analysis.service.ts
│
├── types/                    # TypeScript interfaces & types
│   └── index.ts
│
├── utils/                    # Shared utilities
│   ├── axios-client.ts       # Pre-configured Axios for FastAPI
│   ├── errors.ts             # Custom error classes
│   └── helpers.ts            # Pagination & formatting helpers
│
├── validators/               # Zod validation schemas
│   └── quote.validator.ts
│
├── app.ts                    # Express app factory
└── server.ts                 # Server startup & graceful shutdown
```

---

## Tech Stack

| Technology     | Purpose                          |
| -------------- | -------------------------------- |
| Node.js        | Runtime environment              |
| TypeScript     | Static typing & type safety      |
| Express.js     | HTTP framework                   |
| Prisma ORM     | Database ORM & migrations        |
| SQLite         | Development database             |
| Axios          | HTTP client for FastAPI calls    |
| Zod            | Schema validation                |
| swagger-jsdoc  | OpenAPI documentation generation |
| dotenv         | Environment variable management  |
| ts-node-dev    | Development server with hot reload |

---

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd quote-management-backend

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
```

---

## Environment Variables

| Variable          | Description                 | Default                   |
| ----------------- | --------------------------- | ------------------------- |
| `PORT`            | Server port                 | `3000`                    |
| `NODE_ENV`        | Environment                 | `development`             |
| `DATABASE_URL`    | SQLite database path        | `file:./dev.db`           |
| `FASTAPI_BASE_URL`| FastAPI service URL         | `http://localhost:8000`   |

---

## Database Setup

```bash
# Generate Prisma client
npx prisma generate

# Run migrations (creates SQLite database)
npx prisma migrate dev --name init

# (Optional) Open Prisma Studio for visual database browsing
npx prisma studio
```

---

## Running Locally

```bash
# Development mode (hot reload)
npm run dev

# Production build
npm run build
npm start
```

The server starts at `http://localhost:3000` with Swagger docs at `http://localhost:3000/api-docs`.

---

## API Endpoints

| Method  | Endpoint                    | Description                    |
| ------- | --------------------------- | ------------------------------ |
| `GET`   | `/health`                   | Health check                   |
| `GET`   | `/api/v1/quotes`            | List quotes (paginated)        |
| `GET`   | `/api/v1/quotes/:id`        | Get quote by ID                |
| `POST`  | `/api/v1/quotes`            | Create a new quote             |
| `PATCH` | `/api/v1/quotes/:id/status` | Update quote status            |
| `POST`  | `/api/v1/quotes/:id/analyze`| Trigger AI analysis            |

### Query Parameters (GET /api/v1/quotes)

| Parameter  | Type   | Default | Description              |
| ---------- | ------ | ------- | ------------------------ |
| `page`     | int    | 1       | Page number              |
| `limit`    | int    | 10      | Items per page (max 100) |
| `customer` | string | —       | Filter by customer name  |
| `project`  | string | —       | Filter by project name   |

### Status Values

- `New` (default)
- `In Review`
- `Needs Info`
- `Completed`

---

## Swagger Documentation

Interactive API documentation is available at:

```
http://localhost:3000/api-docs
```

Raw OpenAPI JSON spec:

```
http://localhost:3000/api-docs.json
```

---

## Postman Collection

Import the Postman collection from `postman/Quote_Management_API.postman_collection.json` to test all endpoints.

---

## Design Decisions

Detailed answers to structural and architectural design questions can be found in [DESIGN_ANSWERS.md](./DESIGN_ANSWERS.md).

---

## Completed Assignment

The complete submission profile details, project objectives, architectural overview, and self-reflection can be found in [COMPLETED_ASSIGNMENT.md](./COMPLETED_ASSIGNMENT.md).

---

## Future Improvements

- [ ] **Authentication & Authorization** — JWT-based auth with role-based access
- [ ] **Rate Limiting** — Protect against abuse with express-rate-limit
- [ ] **Database Migration to PostgreSQL** — Replace SQLite for production
- [ ] **Redis Caching** — Cache frequently accessed quotes
- [ ] **WebSocket Notifications** — Real-time analysis status updates
- [ ] **Docker & Docker Compose** — Containerized deployment
- [ ] **CI/CD Pipeline** — Automated testing and deployment
- [ ] **Unit & Integration Tests** — Jest + Supertest test suite
- [ ] **Audit Logging** — Track all quote state changes
- [ ] **API Versioning Strategy** — Header-based or path-based versioning

---

## Contact & Developer Info

* **Developer:** Chandril Mallick
* **Email:** [chandrilmallick1@gmail.com](mailto:chandrilmallick1@gmail.com)
* **Phone:** +91 9733960909

---

## License

ISC
