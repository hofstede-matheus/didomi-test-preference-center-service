# Clean Architecture Guidelines

These guidelines are framework-agnostic and portable to any project. They define the principles, layers, and patterns that govern how code should be organized.

## Core Principle: Dependency Inversion

Dependencies always point inward. Outer layers depend on inner layers, never the reverse:

```
Infrastructure -> Application -> Domain
```

The domain layer knows nothing about databases, HTTP, or frameworks. The application layer knows nothing about specific database implementations or transport protocols. Only the infrastructure layer deals with concrete technologies.

## The Three Layers

### Domain Layer

The innermost layer. Contains pure business logic with zero dependencies on infrastructure or frameworks.

**Contents:**
- **Entities**: Objects that encapsulate business rules and validation. Entities validate their own invariants in constructors and setters. They are NOT ORM/database entities — persistence models live in the infrastructure layer.
- **Repository Interfaces**: Abstract contracts that define how entities are persisted and retrieved. The domain only defines *what* operations exist, not *how* they're implemented.
- **Domain Errors**: Custom error classes for business rule violations (e.g., invalid input, entity not found, uniqueness constraints). These are not HTTP errors — they're domain concepts.
- **Domain Services**: Logic that doesn't belong to a single entity but operates across multiple entities or requires repository access for business decisions.

**Rules:**
- No framework imports (no decorators, no ORM, no HTTP)
- No direct database or external service calls
- Entities must be instantiable with plain data (no constructor injection of services)
- All validation happens in the domain layer

### Application Layer

Orchestrates domain objects to fulfill specific business operations. Each use case represents one action the system can perform.

**Contents:**
- **Use Cases**: Classes with a single `execute()` method that coordinate entities, services, and repositories to perform one business operation. A use case may read from repositories, create/modify entities, enforce business rules via domain services, and write back to repositories.

**Rules:**
- Depends only on domain abstractions (repository interfaces, entities, errors)
- Framework DI decorators (e.g., `@Injectable`, `@Inject`) are the only allowed framework coupling — they're metadata, not logic
- No database queries, SQL, or ORM operations
- No HTTP concepts (status codes, request/response objects)
- One use case = one business operation
- Throws domain errors, never HTTP exceptions

### Infrastructure Layer

The outermost layer. Implements domain interfaces and connects the application to the real world.

**Sub-layers:**
- **Database**: ORM entities (persistence models), repository implementations that fulfill domain interfaces. This is where SQL, ORM queries, and data mapping live.
- **Presentation**: Controllers, DTOs (Data Transfer Objects), filters/middleware. This is where HTTP, WebSocket, or any transport protocol is handled.

**Rules:**
- Implements domain repository interfaces
- Maps between domain entities and persistence models (ORM entities)
- Maps between domain entities and DTOs (transport models)
- Catches domain errors and maps them to transport-specific responses (e.g., HTTP status codes)
- All framework-specific code lives here

## Key Patterns

### Repository Pattern

The domain defines an interface describing persistence operations. The infrastructure provides the implementation.

```
Domain:          interface UserRepository { findById(id): User }
Infrastructure:  class TypeOrmUserRepository implements UserRepository { ... }
```

This allows swapping implementations (e.g., PostgreSQL to MongoDB, or real DB to in-memory for tests) without touching business logic.

### Use Case Pattern

Each use case:
1. Receives input (primitive types or simple DTOs)
2. Calls repositories to load data
3. Creates or modifies domain entities (which validate themselves)
4. Calls domain services for cross-entity logic
5. Persists changes via repositories
6. Returns domain entities or simple results

The use case never knows how data is stored or how results are transported to the client.

### Entity Pattern

Entities encapsulate business rules:
- Private fields with controlled access (getters/setters with validation)
- Constructor validates all inputs — an entity is always in a valid state
- Business logic methods operate on the entity's own data
- Entities are NOT ORM models — they have no database decorators

### Error Handling Pattern

Domain errors represent business rule violations. They bubble up through use cases untouched. The infrastructure layer's presentation sub-layer catches them and translates to the appropriate transport response:

```
Domain:     throw new UserNotFoundError(id)
Use Case:   (doesn't catch — lets it propagate)
Controller: (exception filter catches) -> HTTP 404
```

This keeps HTTP concerns out of the domain and application layers.

## What NOT to Do

- **No framework imports in domain layer**: No ORM decorators, no HTTP decorators, no DI decorators on entities
- **No database logic in use cases**: No SQL, no query builders, no ORM methods
- **No business rules in controllers**: Controllers are thin — they parse input, call a use case, and format output
- **No ORM decorators on domain entities**: Domain entities and persistence entities are separate classes
- **No HTTP concepts in domain/application**: No status codes, no request objects, no response formatting
- **No cross-layer shortcuts**: Don't call a repository implementation directly from a controller — always go through a use case
