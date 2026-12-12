# Project Architecture Guide

## Overview

This is a NestJS REST API for managing user consent preferences (e.g., email notifications, SMS notifications). It follows Clean Architecture with a modular monolith pattern.

## Tech Stack

- **Runtime**: Node.js 26 with TypeScript 6.0.3
- **Framework**: NestJS 12
- **Database**: PostgreSQL 19.0 with TypeORM 1.1
- **Testing**: Jest + Supertest
- **Package Manager**: pnpm

## Architecture

The application is organized as a **modular monolith** following **Clean Architecture** principles. Each business module (user, consent) is self-contained with three layers:

- **Domain**: Business logic, entities, repository interfaces, errors
- **Application**: Use cases that orchestrate domain objects
- **Infrastructure**: Database implementations, HTTP controllers, DTOs

For detailed guidelines, see the linked documents below.

## API

- Swagger UI: `http://localhost:<API_PORT>/docs`
- OpenAPI JSON: `http://localhost:<API_PORT>/docs-json`

## Environment

| File | Purpose |
|------|---------|
| `.env` | Production/development environment variables |
| `.env.test` | Test environment (separate `didomi_test` database) |
| `.env.example` | Template with required variables |
| `docker-compose.yml` | PostgreSQL container setup |

## Key Scripts

```bash
pnpm start:dev          # Start in development mode (watch)
pnpm start:prod         # Start production build
pnpm build              # Build the project

pnpm test:unit          # Run unit tests
pnpm test:e2e           # Run e2e tests (requires running DB)
pnpm test               # Run all tests
pnpm test:unit --coverage # Unit tests; 100% on application and domain code

pnpm lint               # Lint and auto-fix
pnpm check:specs        # Validate Gherkin behavioral specifications
pnpm harness            # Run the agent verification checks

pnpm migration:create   # Create a new TypeORM migration
pnpm migration:up       # Run pending migrations
pnpm migration:down     # Revert last migration
```

## Database

PostgreSQL with TypeORM. Migrations live in `src/core/database/typeorm/migrations/` and run automatically on application startup (`migrationsRun: true`).

Start the database:

```bash
docker-compose up db
```

## Error Handling

Domain errors (business rule violations) are thrown in the domain/application layers and caught by a global exception filter (`DomainErrorToHttpExceptionFilter`) which maps them to appropriate HTTP status codes. Every new domain error must be registered in this filter.

## Repository conventions

- Install with pnpm. Do not add `package-lock.json`, `yarn.lock`, or `npm-shrinkwrap.json`.
- `.env.test` has the same keys as `.env.example`. Every environment name read in `src/`, `test/`, `ormconfig.ts`, and `ormconfig-test.ts` is a key in `.env.example`.
- Register every Nest module except `AppModule` in `src/core/app.module.ts` and `test/helpers.ts`.
- A file in `application/usecases/` is named `*.usecase.ts` or `*.usecase.spec.ts`. Each use case has its sibling spec.
- Each business module under `src/` has `domain/entities`, `domain/errors`, `domain/repositories`, `application/usecases`, `infra/database/typeorm/entities`, `infra/database/typeorm/repositories`, and `infra/presentation/http/dto`.

## Cross-Module Dependencies

Modules export their repository bindings so other modules can import them. Example: `ConsentModule` imports `UserModule` to verify user existence before creating consents.

## Workflow Rules

**After finishing any task, always run:**

```bash
pnpm lint    # Fix lint errors
pnpm test    # Ensure all tests pass
```

Both must pass before considering any task complete.

## Behavioral Specifications

- Read relevant Gherkin specs in `docs/features/` before exploring source code.
- Preserve documented behavior and update specs when behavior changes.
- Run `pnpm harness` before completing code changes.

**Troubleshooting:** If tests fail with `TypeORMError: Driver not Connected`, the database container is not running. Start it with `docker-compose up db`.

## Agent skills and hooks

Edit skills only under `.agents/skills/`, then run `pnpm rulesync:generate`. That refreshes the Claude Code and Grok Build copies and the generated stop hooks. Those harness folders are gitignored. Codex reads `.agents/skills/` directly.

Codex runs the stop hook after `/hooks` trusts the project.

## Detailed Documentation

For deeper context, see these documents:

| Document | Location | Contents |
|----------|----------|----------|
| Clean Architecture Guidelines | [`docs/clean-architecture.AGENTS.md`](docs/clean-architecture.AGENTS.md) | Generic Clean Architecture principles, layer rules, and patterns (portable to any project) |
| Project Structure | [`docs/project-structure.AGENTS.md`](docs/project-structure.AGENTS.md) | Project-specific directory layout, NestJS wiring, module registration |
| Testing Strategy | [`docs/testing.AGENTS.md`](docs/testing.AGENTS.md) | Test scripts, infrastructure, database setup, troubleshooting |
| API Controllers & Swagger | [`docs/api-controllers-and-swagger.AGENTS.md`](docs/api-controllers-and-swagger.AGENTS.md) | Swagger annotations, DTO patterns, controller conventions |
