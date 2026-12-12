# didomi-test-preference-center-service

## Running the API

```bash
cp .env.example .env

pnpm install

docker-compose up db # In a separate terminal or --detach
pnpm start:dev
```

## Tests

### Running the tests

```bash
# all tests
$ pnpm test

# unit tests
$ pnpm test:unit

# integration tests
$ pnpm test:e2e

# unit coverage (100% of application and domain code)
$ pnpm test:unit --coverage
```

## Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on pull requests and on pushes to `main`:

- `pnpm exec biome ci` checks formatting and lint. It does not rewrite files. Local `pnpm lint` still autofixes.
- `pnpm lint:ast-grep` scans the structural rules in `rules/`
- `pnpm lint:deps` checks layer imports and circular dependencies
- `pnpm typecheck`
- `pnpm build`
- `pnpm test:unit --coverage` requires 100% statements, branches, functions, and lines for application and domain code
- `pnpm test:e2e` runs against PostgreSQL 19

The approach of testing was unit tests the application layer, mocking repositories, and integration tests using a real database connection.

```
## unit tests

UpdateUserConsentUseCase
  ✓ should not create a consent with invalid user id
  ✓ should not create a consent with invalid consent id
  ✓ should create a consent

CreateUserUseCase
  ✓ should not create a user with invalid email
  ✓ should not create a user with already existing email
  ✓ should create a user

DeleteUserUseCase
  ✓ should delete a user
  ✓ should delete a user with an invalid, but not call repository

## integration tests

users
  ✓ should be able to create a user with valid email
  ✓ should not be able to create a user with invalid email
  ✓ should not be able to create a user with an already registered email
  ✓ should be able to get a user
  ✓ should not be able to get a user with invalid id
  ✓ should not be able to get a user that does not exist
  ✓ should be able to delete a user
  ✓ should not be able to delete a user with invalid id
  ✓ should not be able to delete a user that does not exist

consents
  ✓ should be able to create a consent
  ✓ should not be able to create a consent with an invalid user
  ✓ should not be able to create a consent with a user that does not exist
  ✓ should not be able to create a consent with an invalid consent
```

## API Docs

### Swagger Docs

<http:localhost:3001/docs>

### OpenAPI Spec

<http://localhost:3001/docs-json>

## Architecture & Design

### System Context Diagram

```mermaid

C4Component
title Component diagram for REST API System

Boundary(external, "External", "") {
    ContainerDb(db, "Database", "PostgreSQL", "Stores application data")
    Person(user, "API Consumer")
}

Container_Boundary(api, "Nest.js API") {

    Boundary(infra_boundary, "Infrastructure", "") {
        Boundary(controller_boundary, "HTTP Controllers", "") {
            Component(ConsentController, "ConsentController")
            Component(UserController, "UserController")
        }

        Boundary(repository_implementation_boundary, "Repository Implementation", "") {
            Component(TypeOrmUserConsentRepository, "TypeOrmUserConsentRepository")
            Component(TypeOrmUsersRepository, "TypeOrmUsersRepository")
        }
    }

    Boundary(application_boundary, "Application", "") {
        Boundary(usecases_boundary, "Usecases", "") {
            Component(CreateUserUseCase, "CreateUserUseCase")
            Component(DeleteUserUseCase, "DeleteUserUseCase")
            Component(GetUserUseCase, "GetUserUseCase")
            Component(UpdateUserConsentUseCase, "UpdateUserConsentUseCase")
        }
    }

    Boundary(domain_boundary, "Domain", "") {
        Boundary(repository_interfaces_boundary, "Repository Interfaces", "") {
            Component(UserRepository, "UserRepository")
            Component(UserConsentRepository, "UserConsentRepository")
        }

        Boundary(services_boundary, "Services", "") {
            Component(UserService, "UserService")
        }

        Boundary(entities_boundary, "Entities", "") {
            Component(UserEntity, "UserEntity")
            Component(UserConsentEntity, "UserConsentEntity")
        }


    }

}

Rel(user, ConsentController, "Makes HTTP requests", "JSON/HTTPS")
Rel(user, UserController, "Makes HTTP requests", "JSON/HTTPS")

Rel(ConsentController, UpdateUserConsentUseCase, "Uses")
Rel(UserController, CreateUserUseCase, "Uses")
Rel(UserController, DeleteUserUseCase, "Uses")
Rel(UserController, GetUserUseCase, "Uses")

Rel(CreateUserUseCase, UserService, "Uses")
Rel(CreateUserUseCase, UserRepository, "Uses")
Rel(CreateUserUseCase, UserEntity, "Uses")

Rel(DeleteUserUseCase, UserRepository, "Uses")

Rel(GetUserUseCase, UserRepository, "Uses")
Rel(GetUserUseCase, UserEntity, "Uses")

Rel(UpdateUserConsentUseCase, UserConsentRepository, "Uses")
Rel(UpdateUserConsentUseCase, UserRepository, "Uses")
Rel(UpdateUserConsentUseCase, UserConsentEntity, "Uses")

Rel(TypeOrmUsersRepository, UserRepository, "Implements")
Rel(TypeOrmUserConsentRepository, UserConsentRepository, "Implements")

Rel(TypeOrmUsersRepository, db, "Reads/Writes", "SQL")
Rel(TypeOrmUserConsentRepository, db, "Reads/Writes", "SQL")


UpdateLayoutConfig($c4ShapeInRow="1", $c4BoundaryInRow="2")


```

### Code Design

This Nest.js application is modular monolith with a clean architecture layered architecture. Each module of the application is divided into the following layers:

- **Domain Layer**: Contains the core of the application business logic of the application. Contains entities, domain errors, repositories interfaces, and domain services.

- **Application Layer**: Contains the use cases of the application, responsible for orchestrating the domain layer and the infrastructure layer.

- **Infrastructure Layer**: Contains the implementation of the repositories interfaces, database connection, and the presentation layer (controllers). In this case, the presentation layer is implemented using Nest.js HTTP controllers and the repositories are implemented using TypeORM/PostgreSQL.

Each module is divided in the layers above.

### Modules

- **User Module**: Contains the user agregate root, and every functionality related to user.

- **Consent Module**: Contains the consent agregate root, and every functionality related to the consent actor.

- **Core Module**: Contains the shared logic of the application, like the error handling, the validation pipe, and the configuration service.

### Database

- PostgreSQL 19.0

#### Database Schema

```mermaid

erDiagram
    users {
        uuid id PK
        text email
    }
    users_consents {
        uuid id PK
        text consent_id
        boolean enabled
        uuid user_id FK
        timestamp created_at
    }

    users ||--o{ users_consents : has
```

## Harness

The agent harness is split into two kinds.

**Computational** checks return pass or fail. The agent cannot satisfy them by explaining.

- **Biome** lints and formats TypeScript. `pnpm lint` runs `pnpm lint:biome` (`biome check --write`), `pnpm lint:ast-grep`, and `pnpm lint:deps`.
- **ast-grep** scans the tree with the rules in `rules/`. Those rules keep the structural boundaries (use cases, DTOs, TypeORM entities, migrations, domain errors) and reject `^` or `~` dependency versions in `package.json`.
- **dependency-cruiser** checks layer imports and circular dependencies. Domain does not depend on application, infrastructure, or TypeORM. Application does not depend on infrastructure, TypeORM, or Express. Controllers do not import repositories, domain services, or TypeORM. Only a Nest module imports a TypeORM repository class.
- **Stop hook** (`scripts/hooks/check.sh`) runs after an agent turn for Cursor, Claude Code, Codex, and Grok Build. It runs `pnpm harness`: `biome check` without `--write`, `pnpm lint:ast-grep`, `pnpm lint:deps`, `pnpm typecheck`, `pnpm check:specs`, `pnpm test:unit --coverage`, and `pnpm rulesync:check`. A failure is sent back to the agent.
- **Gherkin specs** in `docs/features/` describe behavior for agents. `pnpm check:specs` parses them and checks their structure. It does not execute them.
- **Tests** are Jest. Unit tests cover use cases with mocked repositories. End-to-end tests call the HTTP API against a real database.

**Inferential** guidance is text the agent reads and follows.

- **`AGENTS.md`** is the entry point. It describes the stack, the module layout, the repository conventions, and the requirement to run lint and tests before finishing.
- **`docs/*.AGENTS.md`** explain clean architecture, the source layout, controllers and Swagger, and the testing setup.
- **Skills** in `.agents/skills/` are procedures for a new module, a new endpoint, a domain error, a migration, and for unit and integration tests. Edit them only in that directory. Rulesync reads it from there.

### Rulesync

`pnpm rulesync:generate` writes `.claude/skills/`, `.grok/skills/`, and the Claude Code, Codex, Grok Build, and Cursor hook files. Those folders are gitignored. Codex loads `.agents/skills/` itself. `pnpm rulesync:check` reports drift in the generated files.

Codex runs the hook after `/hooks` trusts the project.
