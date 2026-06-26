# Design Questions & Answers

Thoughtful answers to key architectural and backend engineering questions.

---

## 1. Why Controller → Service → Repository?

This three-layer pattern enforces **separation of concerns**, which is the single most impactful decision for long-term maintainability:

- **Controllers** handle HTTP serialization/deserialization only. They know about `req` and `res` but nothing about databases or business rules. This means swapping Express for Fastify, or adding a GraphQL layer, requires zero changes to business logic.
- **Services** encapsulate business rules. They orchestrate multiple repositories, call external services, and enforce invariants. A service like `analyzeQuote()` coordinates finding a quote, calling FastAPI, validating the response, and persisting the result — none of which belongs in a controller or repository.
- **Repositories** are the only layer that speaks to the database. If we migrate from SQLite to PostgreSQL, or from Prisma to TypeORM, only repository files change. Services remain untouched.

This pattern also makes **testing straightforward**: mock the repository to unit-test services, mock the service to unit-test controllers. Each layer has a single responsibility and a well-defined interface.

---

## 2. Handling Slow FastAPI Responses

The current implementation uses a **10-second timeout** on the Axios client. In production, I would layer the following strategies:

1. **Circuit Breaker** — After N consecutive failures (e.g., 5), stop calling FastAPI for a cooldown period (e.g., 30 seconds). This prevents cascading failures and gives the upstream service time to recover. Libraries like `opossum` implement this pattern.
2. **Async Processing with a Queue** — For truly production workloads, the analysis should be asynchronous. The `/analyze` endpoint would enqueue a job (BullMQ + Redis), return a `202 Accepted` with a job ID, and the client polls or receives a webhook when the analysis completes. This decouples request latency from FastAPI response time.
3. **Caching** — If the same quote is analyzed multiple times with no changes, return the cached result. The current `upsert` approach already supports this partially — we could add a TTL-based cache check before calling FastAPI.
4. **Request Timeout + Retry** — Implement exponential backoff retries (1s → 2s → 4s) with jitter for transient failures, while keeping the overall request timeout reasonable.

---

## 3. Handling Invalid JSON from FastAPI

The service uses **Zod to validate the FastAPI response shape** before storing anything:

```typescript
const parsed = fastapiResponseSchema.safeParse(fastapiResponse);
if (!parsed.success) {
  throw new BadGatewayError('FastAPI returned an invalid response format');
}
```

This is a **defensive boundary** — we never trust external service responses. If FastAPI returns malformed JSON (syntax error), Axios itself will throw. If it returns valid JSON but with a wrong shape (missing `risk`, wrong type for `confidence`), Zod catches it. Either way, the client receives a clear **502 Bad Gateway** error and the database stays clean.

In production, I would also:

- Log the raw response body for debugging
- Alert the on-call team via monitoring (e.g., PagerDuty)
- Track error rates per upstream service

---

## 4. Scaling to 500,000 Records

SQLite is a development convenience. For 500K+ records:

**Database:**

- Migrate to **PostgreSQL** — change one line in `schema.prisma` (`provider = "postgresql"`)
- Add **composite indexes**: `(customer, created_date)` and `(project, status)` for the most common query patterns
- Implement **cursor-based pagination** instead of offset-based to avoid the `OFFSET N` performance cliff

**Application:**

- Add **Redis caching** for hot paths (e.g., frequently accessed quotes, pagination counts)
- Use **connection pooling** (PgBouncer or Prisma's built-in pool) to manage database connections
- Implement **read replicas** for GET endpoints while directing writes to the primary

**API:**

- Enforce **maximum page sizes** (already done: `limit ≤ 100`)
- Add **ETags** and `If-None-Match` for conditional responses
- Consider **search indices** (Elasticsearch, pg_trgm) for full-text search if partial matching becomes a bottleneck

---

## 5. Concurrent Status Updates

Two users simultaneously calling `PATCH /quotes/:id/status` creates a **race condition**. The current implementation does a read-then-write, which is not atomic.

**Solutions by escalating complexity:**

1. **Optimistic Concurrency Control** — Add a `version` column (integer). Read the current version, include it in the WHERE clause of the UPDATE:

   ```sql
   UPDATE quote_requests SET status = 'Completed', version = version + 1
   WHERE id = ? AND version = ?
   ```

   If zero rows are affected, return **409 Conflict**. This is my preferred approach — it's simple, lock-free, and transparent to the client.
2. **Database-Level Locking** — Use `SELECT ... FOR UPDATE` (PostgreSQL) to acquire a row-level lock before updating. Prisma supports this via `$transaction` with isolation levels.
3. **Application-Level Locks** — Use a distributed lock (Redis SETNX) for critical sections. This is more complex and only justified if updates involve multiple resources.

For this project's scale, **optimistic locking with a version field** is the right balance of safety and simplicity.

---

## 6. Versioning Analysis Results

The current `upsert` approach replaces the previous analysis. For production, I would implement **versioned analysis history**:

**Schema Change:**

```prisma
model AnalysisResult {
  id            String   @id @default(uuid())
  quote_id      String   // Remove @unique — allow multiple per quote
  version       Int      @default(1)
  risk          String
  confidence    Int
  missing_items String
  analyzed_at   DateTime @default(now())
  is_current    Boolean  @default(true)

  quote QuoteRequest @relation(fields: [quote_id], references: [id])

  @@unique([quote_id, version])
}
```

**Behavior:**

- When a new analysis arrives, mark all existing analyses for that quote as `is_current = false`, then insert the new one with `is_current = true` and `version = prev + 1`
- `GET /quotes/:id` returns only the current analysis
- A new endpoint `GET /quotes/:id/analysis/history` returns all versions
- This enables **auditability**, **rollback**, and **trend analysis** across analysis runs

---

## 7. Where Should Business Rules Live?

**Business rules belong exclusively in the Service layer.** This is non-negotiable in Clean Architecture.

**Why not in Controllers?**
Controllers are tied to HTTP. If you add a CLI, a cron job, or a message queue consumer, business rules in controllers must be duplicated.

**Why not in Repositories?**
Repositories are data access mechanics. A rule like "you can only analyze a quote if its status is 'In Review'" has nothing to do with SQL. Putting it in the repository couples business decisions to data storage.

**Example from this project:**

```typescript
// ✅ Correct — in QuoteService
async updateQuoteStatus(id: string, status: QuoteStatus) {
  const existing = await quoteRepository.findById(id);
  if (!existing) throw new NotFoundError('Quote', id);
  // Business rule: validate status transition would go here
  return quoteRepository.updateStatus(id, status);
}

// ❌ Wrong — this logic in the controller or repository
```

The Service layer is the **single source of truth** for "what the system does." Controllers decide "how to receive the request," repositories decide "how to store the data," but services decide "what should happen."
