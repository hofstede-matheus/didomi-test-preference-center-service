# Testing Strategy & Instructions

This document covers the testing approach, infrastructure, and workflow rules for this project.

## Testing Strategy

The project uses two complementary test levels:

1. **Unit Tests** — Test use cases in isolation with mocked repositories. Fast, no database needed. Validate business logic and control flow.
2. **E2E (Integration) Tests** — Test the full HTTP lifecycle with a real PostgreSQL database. Validate that all layers work together correctly.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run test` | Run all tests (unit + e2e) sequentially |
| `npm run test:unit` | Run only unit tests |
| `npm run test:e2e` | Run only e2e tests |
| `npm run test:unit -- --coverage` | Run unit tests and require 100% coverage of application and domain code |

## Configuration Files

- **`test/jest-unit.json`**: Unit test config. Root: `../src`. Matches `*.spec.ts` files.
- **`test/jest-e2e.json`**: E2E test config. Root: `.` (test directory). Matches `*.e2e-spec.ts` files.

## Test Infrastructure

### `test/helpers.ts`

Central test configuration. Exports `TEST_METADATA` — a NestJS module metadata object used to bootstrap the test application:

```typescript
export const TEST_METADATA = {
  imports: [
    ConfigModule.forRoot({ envFilePath: '.env.test' }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      // ... connection from env vars
      migrations: ['src/core/database/typeorm/migrations/*.ts'],
      migrationsRun: true,
      entities: [UserTypeOrmEntity, UserConsentTypeOrmEntity],
    }),
    UserModule,
    ConsentModule,
  ],
};
```

When adding a new module, update this file to include its TypeORM entity and NestJS module.

### `ormconfig-test.ts`

Exports `connectionSource` — a raw TypeORM DataSource used for direct database operations in tests (cleanup, seeding).

### `.env.test`

Test environment variables:
```
POSTGRES_HOST=localhost
POSTGRES_DB=didomi_test
POSTGRES_USER=didomi
POSTGRES_PASSWORD=supersafepassword
POSTGRES_PORT=5432
```

## Database for Tests

E2E tests require a running PostgreSQL instance:

```bash
docker-compose up db
```

The test database (`didomi_test`) is configured in `.env.test`. Migrations run automatically when the test application starts.

## Workflow Rules

**After finishing any task, always run:**

```bash
npm run lint    # Fix any lint errors
npm run test    # Ensure all tests pass
```

These two commands must pass before considering any task complete.

## Troubleshooting

### `TypeORMError: Driver not Connected`

The database container is not running. Fix:

```bash
docker-compose up db
```

Then re-run the tests.

### Tests passing locally but failing in CI

Check that the CI environment has the correct `.env.test` values and a running PostgreSQL instance.

## Detailed Patterns

For step-by-step instructions on writing tests, see the skills:
- **Unit tests**: `.agents/skills/unit-testing-usecases/SKILL.md`
- **Integration tests**: `.agents/skills/integration-testing/SKILL.md`
- **Adding an endpoint**: `.agents/skills/adding-endpoint/SKILL.md`
