# Backend Internship Assignment: Node.js + TypeScript + FastAPI Integration

## Section 0:  Profile Info

* **Your Name:** chandril mallick
* **Phone No:** 9733960909
* **Email id:** **chandrilmallick1@gmail.com**

---

## Section 1: Project Objective & Overview

### Objective

Build a production-quality, highly resilient **Quote Management Backend** that integrates with an external **FastAPI AI Analysis Service**. The application demonstrates clean architecture, static typing via TypeScript, schema validation, robust error handling, database persistence via Prisma, and self-documenting APIs with Swagger.

### Tech Stack

* **Runtime**: Node.js (v18+)
* **Language**: TypeScript (Strict mode)
* **Framework**: Express.js
* **ORM**: Prisma ORM
* **Database**: SQLite (Development)
* **HTTP Client**: Axios (configured with timeouts and error boundaries)
* **Validation**: Zod (runtime type safety)
* **Documentation**: Swagger UI & OpenAPI 3.0 via `swagger-jsdoc`
* **Development Tooling**: `ts-node-dev` for live reloading

---

## Section 2: Architectural Design (Controller-Service-Repository)

This backend implements **Clean Architecture** to enforce separation of concerns, enhance testability, and ensure scalability.

```
                  ┌───────────────────────────────┐
                  │          HTTP Request         │
                  └───────────────┬───────────────┘
                                  │
                                  ▼
                  ┌───────────────────────────────┐
                  │           Controller          │  <-- Parses HTTP / Validates Schemas
                  └───────────────┬───────────────┘
                                  │
                                  ▼
                  ┌───────────────────────────────┐
                  │            Service            │  <-- Coordinates Business Logic
                  └───────────────┬───────────────┘
                                  │
            ┌─────────────────────┴─────────────────────┐
            ▼                                           ▼
┌───────────────────────┐                   ┌───────────────────────┐
│       Repository      │                   │    Axios API Client   │
└───────────┬───────────┘                   └───────────┬───────────┘
            │                                           │
            ▼                                           ▼
┌───────────────────────┐                   ┌───────────────────────┐
│     SQLite Database   │                   │    FastAPI Service    │
└───────────────────────┘                   └───────────────────────┘
```

### Responsibility Breakdown

1. **Controller Layer (`src/controllers`)**:
   * Receives incoming HTTP requests.
   * Parses parameters, query strings, and request bodies.
   * Delegates actual business decisions to the Service layer.
   * Formats and returns standardized JSON responses.
2. **Service Layer (`src/services`)**:
   * Encapsulates all domain-specific business rules.
   * Orchestrates database transactions through repositories.
   * Performs external network calls to the FastAPI service.
   * Enforces data integration integrity (e.g. mapping and validating external JSON).
3. **Repository Layer (`src/repositories`)**:
   * Interacts directly with the SQLite database via Prisma Client.
   * Performs basic CRUD operations with zero knowledge of business rules or HTTP.

---

## Section 3: Design Questions & Answers

### 1. Why Controller → Service → Repository?

* **Separation of Concerns**: Each layer has a single responsibility. Controllers only care about HTTP protocols. Services only care about business logic. Repositories only care about data access.
* **Technology Independence**: If we migrate from Express to Fastify, only the controllers change. If we migrate from SQLite/Prisma to PostgreSQL/TypeORM, only the repositories change. The core business rules in the services remain 100% untouched.
* **Testability**: We can easily unit-test the Service layer by mocking repositories and the external API client. We do not need to boot a database or spin up an Express server to verify business logic.

### 2. Handling Slow FastAPI Responses

In a high-throughput production environment, calling a slow external API synchronously during a request is a bottleneck. We handle and mitigate this via:

* **Configured Timeouts**: We enforce a strict timeout (e.g., 10 seconds) on the Axios client to prevent requests from hanging indefinitely and consuming server connection pools.
* **Async Job Queues (Recommended for Scale)**: For long-running analyses, we decouple the API by using a message queue (like BullMQ with Redis). The backend saves the quote, enqueues the analysis task, returns a `202 Accepted` status with a Job ID, and processes the analysis out-of-band. The client can poll or receive a webhook notification.
* **Circuit Breakers**: We wrap the FastAPI call in a circuit breaker (e.g., using `opossum`). If the FastAPI service fails or times out repeatedly, the circuit trips and immediately returns a cached or fallback value without attempting network calls, allowing the upstream service to recover.
* **TTL Caching**: If the input data has not changed, we can cache the analysis result in Redis to avoid redundant external network overhead.

### 3. Handling Invalid JSON from FastAPI

External services are untrusted boundaries. We defend our database integrity using **Zod runtime schema validation**:

* **Defensive Validation**: After calling FastAPI, we immediately run `fastapiResponseSchema.safeParse(response)`.
* **Graceful Failure**: If the JSON is syntactically invalid or does not match our expected schema (e.g., missing fields, incorrect data types), the validator catches it. The application logs the error with the trace ID and returns a `502 Bad Gateway` to the client instead of inserting corrupted data or throwing an uncaught 500 runtime crash.

### 4. Scaling to 500,000 Records

To scale this database and codebase to 500,000+ records, we would implement:

* **Database Migration**: Move from SQLite to a production-grade database like **PostgreSQL**.
* **Indexing**: Add indexes on frequently filtered fields like `customer` and `project` in Prisma.
* **Cursor-Based Pagination**: Transition from offset-based pagination (`page` and `limit`) to cursor-based pagination. Offset pagination performs a full-table scan for large pages, leading to $O(N)$ execution time, whereas cursor pagination maintains constant $O(1)$ performance.
* **Connection Pooling**: Implement connection pool managers (like Prisma Accelerate or PgBouncer) to recycle database connections.
* **Read Replicas**: Separate database reads and writes, routing GET requests to read-replicas.

### 5. Concurrent Status Updates (Race Conditions)

If two users attempt to update a quote's status concurrently:

* **Optimistic Concurrency Control (OCC)**: We add a `version` column (integer) to the `QuoteRequest` table. Every update query checks that the database version matches the version read initially:

  ```sql
  UPDATE "QuoteRequest" SET status = 'Completed', version = version + 1
  WHERE id = :id AND version = :version;
  ```

  If zero rows are updated, it means another request modified the record in the meantime, and we return a `409 Conflict` error.
* **Pessimistic Locking**: In databases like PostgreSQL, we can use `SELECT ... FOR UPDATE` via Prisma transactions to lock the row while the update is evaluated.

### 6. Versioning Analysis Results

To keep a history of AI analyses rather than overwriting the single `AnalysisResult` row:

* **One-to-Many Relationship**: Change the relation between `QuoteRequest` and `AnalysisResult` from one-to-one to one-to-many.
* **Version/Timestamp Columns**: Add a `version` column (autoincrementing integer per quote) and a `is_current` boolean flag to `AnalysisResult`.
* **Query Filter**: Modify `GET /quotes/:id` to join only the `AnalysisResult` where `is_current = true`. Create a new endpoint `GET /quotes/:id/analyses` to fetch the complete chronological history of analyses.

### 7. Where Should Business Rules Live?

* **Service Layer**: Business rules must live in the Service layer.
* **Why not Controllers?** Controllers are specific to HTTP. If we later add an event listener, a CLI tool, or a gRPC endpoint, any business logic inside Express controllers would have to be duplicated or refactored.
* **Why not Repositories?** Repositories are abstraction wrappers around the database. Placing business logic in repositories couples business rules directly to the persistence technology, violating clean architecture.

---

---

## Section 4: AI Usage Reflection

### 1. Did you use AI tools?

Yes. I used an AI coding assistant to speed up project setup, generate initial boilerplate code, and review . All core business logic, architecture, and final implementation decisions were written, integrated, and verified by me.

### 2. Which sections used AI?

* Initial project setup (TypeScript configuration and dependency suggestions).
* Basic Express project structure and routing boilerplate.
* Swagger/OpenAPI configuration template.
* General code review and debugging suggestions during development.

### 3. What did you implement yourself?

* Designed and implemented the Controller–Service–Repository architecture.
* Developed all REST API endpoints and business logic.
* Integrated the Node.js backend with the FastAPI service, including response validation and error handling.
* Implemented centralized middleware for logging, request ID generation, validation, and error handling.
* Designed the Prisma database models and repository layer.
* Implemented pagination, search functionality, and status update workflows.
* Created the automation script for capturing Swagger API screenshots using Puppeteer.
* Tested the APIs using Postman and verified end-to-end functionality.

### 4. What design decisions were yours?

* Implemented strict request and response validation using Zod to ensure reliable communication between the Node.js backend and the FastAPI service.
* Introduced unique Request IDs for every request to improve traceability across logs and responses.
* Designed a centralized error-handling strategy using custom application error classes (such as `ValidationError`, `BadGatewayError`, and `ServiceUnavailableError`) to provide consistent and meaningful API responses.
* Chose a layered architecture (Controller → Service → Repository) to separate responsibilities and improve maintainability.
* Implemented serialization and deserialization for the `missing_items` field to efficiently store array data in SQLite.

### 5. What would you improve if you had one more day?

* Add comprehensive unit and integration tests using Jest and Supertest, including mocked FastAPI and Prisma interactions.
* Implement optimistic locking with a version field to safely handle concurrent updates.
* Introduce Redis caching for frequently accessed quote and analysis data to improve performance.
* Replace synchronous FastAPI calls with an asynchronous job queue (BullMQ) supporting retries and exponential backoff.
* Containerize the application with Docker Compose and add a CI/CD pipeline for automated testing and deployment.

## Section 5: API Documentation & Live Screenshots

### Interactive Swagger Docs

Swagger UI documentation is served locally at:
`http://localhost:3000/api-docs`

Below is the verified screenshot of the running Swagger UI showing all implemented API paths and schema models:

![Swagger API Documentation](./screenshots/swagger_api_real.png)
