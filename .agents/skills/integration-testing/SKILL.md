---
name: integration-testing
description: Write end-to-end integration tests that exercise the full HTTP request lifecycle with a real PostgreSQL database.
---

# Skill: Integration (E2E) Testing

This skill teaches how to write end-to-end integration tests that exercise the full HTTP request lifecycle with a real PostgreSQL database.

## File Naming & Location

- Place e2e tests in `test/<feature>.e2e-spec.ts`
- Example: `test/users.e2e-spec.ts`, `test/consents.e2e-spec.ts`

## Test Structure Template

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { connectionSource } from '../ormconfig-test';
import { TEST_METADATA } from './helpers';

describe('feature name', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    await connectionSource.initialize();

    const moduleFixture: TestingModule =
      await Test.createTestingModule(TEST_METADATA).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await connectionSource.destroy();
  });

  afterEach(async () => {
    // Clean all tables touched by your tests
    await connectionSource.query('DELETE FROM your_table');
    // Use quotes for table names with special characters
    await connectionSource.query('DELETE FROM "table-with-dashes"');
  });

  it('should create a resource', () => {
    return request(app.getHttpServer())
      .post('/resource')
      .send({ field: 'value' })
      .expect(201);
  });

  it('should reject invalid input', () => {
    return request(app.getHttpServer())
      .post('/resource')
      .send({ field: 'invalid' })
      .expect(422);
  });

  it('should test a complete workflow', async () => {
    // Step 1: Create
    const createResponse = await request(app.getHttpServer())
      .post('/resource')
      .send({ field: 'value' })
      .expect(201);

    const id = (createResponse.body as { id: string }).id;

    // Step 2: Retrieve and verify
    const getResponse = await request(app.getHttpServer())
      .get(`/resource/${id}`)
      .expect(200);

    expect((getResponse.body as { field: string }).field).toBe('value');
  });
});
```

## Key Rules

### 1. Use TEST_METADATA from helpers.ts

The test infrastructure is centralized in `test/helpers.ts`. It exports `TEST_METADATA` which configures:
- `.env.test` environment variables
- TypeORM connection to the test database (`didomi_test`)
- Auto-running migrations
- All module imports

```typescript
import { TEST_METADATA } from './helpers';
```

### 2. When Adding a New Module to E2E Tests

Update `test/helpers.ts` to include the new module and its TypeORM entities:

```typescript
// In test/helpers.ts
import { NewModule } from '../src/new-module/new-module.module';
import { NewTypeOrmEntity } from '../src/new-module/infra/database/typeorm/entities/new.entity';

export const TEST_METADATA = {
  imports: [
    ConfigModule.forRoot({ envFilePath: '.env.test' }),
    TypeOrmModule.forRoot({
      // ... existing config ...
      entities: [UserTypeOrmEntity, UserConsentTypeOrmEntity, NewTypeOrmEntity],
    }),
    UserModule,
    ConsentModule,
    NewModule,  // Add new module here
  ],
};
```

### 3. Database Lifecycle

- **beforeAll**: Initialize the database connection and NestJS app. Migrations run automatically.
- **afterAll**: Close the app and destroy the database connection.
- **afterEach**: Clean all tables to ensure test isolation. Use raw SQL `DELETE FROM` statements.

```typescript
afterEach(async () => {
  await connectionSource.query('DELETE FROM users');
  await connectionSource.query('DELETE FROM "users-consents"');
});
```

Always quote table names that contain special characters (dashes, spaces).

### 4. HTTP Request Patterns with Supertest

```typescript
// POST with body
request(app.getHttpServer())
  .post('/endpoint')
  .send({ key: 'value' })
  .expect(201);

// GET with path params
request(app.getHttpServer())
  .get(`/endpoint/${id}`)
  .expect(200);

// DELETE
request(app.getHttpServer())
  .delete(`/endpoint/${id}`)
  .expect(200);
```

Use `return` for simple assertions (returns the supertest promise). Use `await` when you need the response body for subsequent steps.

### 5. Response Body Assertions

When you need to inspect the response body, `await` the request and cast the body:

```typescript
const response = await request(app.getHttpServer())
  .post('/users')
  .send({ email: 'valid@email.com' })
  .expect(201);

const userId = (response.body as { id: string }).id;
expect(userId).toBeDefined();
```

### 6. What to Test

- **Success paths**: resource creation, retrieval, updates, deletion
- **Validation errors**: invalid input returns proper HTTP status (422 for validation, 404 for not found)
- **Business rule violations**: duplicate entries, referencing non-existent resources
- **Complete workflows**: create -> update -> retrieve to verify the full data flow

### 7. Database Requirement

E2E tests require a running PostgreSQL instance. The test database is configured in `.env.test`:

```
POSTGRES_HOST=localhost
POSTGRES_DB=didomi_test
POSTGRES_USER=didomi
POSTGRES_PASSWORD=supersafepassword
POSTGRES_PORT=5432
```

Start the database with:

```bash
docker-compose up db
```

If tests fail with `TypeORMError: Driver not Connected`, the database container is not running.

## Running E2E Tests

```bash
npm run test:e2e
```

Configuration: `test/jest-e2e.json` — runs all `*.e2e-spec.ts` files under `test/`.
