# Project-Specific Source Structure

This document describes how this specific project implements Clean Architecture. For generic principles, see `docs/clean-architecture.AGENTS.md`.

## Top-Level Source Layout

```
src/
├── main.ts              # Application entry point (NestJS bootstrap + Swagger setup)
├── core/                # Shared infrastructure (not a business module)
├── user/                # User bounded context
└── consent/             # Consent bounded context
```

## Module Structure

Each business module (`user/`, `consent/`) follows the same internal structure:

```
<module>/
├── <module>.module.ts              # NestJS module definition
├── domain/
│   ├── entities/                   # Domain entities with business logic
│   ├── errors/                     # Domain error classes
│   ├── repositories/               # Repository interfaces + Symbol tokens
│   └── services/                   # Domain services (optional)
├── application/
│   └── usecases/                   # Use cases + their unit tests (.spec.ts)
└── infra/
    ├── database/
    │   └── typeorm/
    │       ├── entities/           # TypeORM persistence entities
    │       └── repositories/       # Repository implementations
    └── presentation/
        └── http/
            ├── <module>.controller.ts
            └── dto/                # Request/Response DTOs with Swagger decorators
```

## Core Directory

`src/core/` contains shared infrastructure that all modules use:

### `core/shared/helpers/`
- **`usecase.ts`**: The `UseCase` interface — all use cases implement `execute(...args: any[]): Promise<any>`
- **`errors.ts`**: The `DomainError` base class — all domain errors extend this
- **`interfaces.ts`**: Shared TypeScript interfaces

### `core/config/`
- **`postgres.config.ts`**: PostgreSQL connection configuration loaded from environment variables

### `core/database/typeorm/migrations/`
- TypeORM migrations for all modules. Naming: `<timestamp>-<Description>.ts`
- Migrations run automatically on application startup (`migrationsRun: true`)

### `core/infra/presentation/http/`
- **`filters/domain-error-to-http-exception.filter.ts`**: Global exception filter. Maps domain errors to HTTP status codes via a `switch` on `exception.constructor`. Every new domain error must be registered here.
- **`docs/swagger.ts`**: Swagger/OpenAPI configuration constants

### `core/constants.ts`
- Shared constants like `EMAIL_VALIDATION_REGEX`

## NestJS-Specific Patterns

### Repository Injection with Symbols

Repositories use a Symbol as the injection token (not a class or string):

```typescript
// Domain: interface + Symbol in the same file
export interface UserRepository { ... }
export const UserRepository = Symbol('UserRepository');

// Module: bind interface to implementation
{ provide: UserRepository, useClass: TypeOrmUsersRepository }

// Use case: inject by Symbol
@Inject(UserRepository) private readonly userRepository: UserRepository
```

### Module Registration

Each module declares its dependencies in `@Module()`:
- **imports**: TypeORM entities via `TypeOrmModule.forFeature([...])`, other modules
- **controllers**: HTTP controllers
- **providers**: Use cases, domain services, repository bindings (`{ provide: Symbol, useClass: Impl }`)
- **exports**: Repository bindings that other modules need

### Cross-Module Dependencies

Modules can import other modules to access their exported providers. Example: `ConsentModule` imports `UserModule` to access `UserRepository` for checking if a user exists.

### Root Module

`src/core/app.module.ts` is the root NestJS module. It imports:
- `ConfigModule.forRoot()` with database config
- `TypeOrmModule.forRootAsync()` for database connection
- All business modules (`UserModule`, `ConsentModule`, etc.)

Every new module must be registered here.
