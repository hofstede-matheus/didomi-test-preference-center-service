---
name: unit-testing-usecases
description: Write unit tests for use cases by mocking infrastructure dependencies.
---

# Skill: Unit Testing Use Cases

This skill teaches how to write unit tests for use cases in this project. Unit tests validate business logic in isolation by mocking infrastructure dependencies (repositories).

## File Naming & Location

- Place the test file next to the use case: `src/<module>/application/usecases/<UseCaseName>.usecase.spec.ts`
- Example: `CreateUser.usecase.ts` -> `CreateUser.usecase.spec.ts`

## Test Structure Template

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { MyUseCase } from './My.usecase';
import { MyRepository } from '../../domain/repositories/my.repository';
// Import domain errors and entities as needed

describe('MyUseCase', () => {
  let useCase: MyUseCase;
  let repository: MyRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MyUseCase,
        {
          provide: MyRepository,       // Symbol-based injection token
          useValue: {
            create: jest.fn(),         // Mock every method used by the use case
            findById: jest.fn(),
          },
        },
        // Include real domain services if the use case depends on them
        // MyService,
      ],
    }).compile();

    useCase = module.get<MyUseCase>(MyUseCase);
    repository = module.get<MyRepository>(MyRepository);
  });

  it('should handle the success case', async () => {
    // Arrange
    jest.spyOn(repository, 'findById').mockResolvedValueOnce(someEntity);

    // Act
    const result = await useCase.execute(input);

    // Assert
    expect(repository.findById).toHaveBeenCalledTimes(1);
    expect(result).toBeDefined();
  });

  it('should throw DomainError on invalid input', async () => {
    // Arrange
    const invalidInput = '...';

    // Act & Assert
    await expect(useCase.execute(invalidInput)).rejects.toThrow(
      SomeDomainError,
    );
    expect(repository.create).toHaveBeenCalledTimes(0);
  });
});
```

## Key Rules

### 1. Use NestJS Testing Module

Always create the test module with `Test.createTestingModule`. This mirrors the real DI setup:

```typescript
const module: TestingModule = await Test.createTestingModule({
  providers: [UseCase, { provide: RepoSymbol, useValue: { ... } }],
}).compile();
```

### 2. Mock Repositories via `useValue`

Repositories are injected using Symbol tokens. Mock them with `useValue` containing `jest.fn()` for each method:

```typescript
{
  provide: UserRepository,    // This is a Symbol('UserRepository')
  useValue: {
    create: jest.fn(),
    findByEmail: jest.fn(),
    findById: jest.fn(),
    delete: jest.fn(),
  },
}
```

Only mock the methods that the use case actually calls. Check the use case constructor and `execute()` method to know which repository methods are needed.

### 3. Include Real Domain Services

If the use case depends on a domain service (like `UserService`), include it as a real provider. The service will receive the mocked repository through DI:

```typescript
providers: [
  CreateUserUseCase,
  { provide: UserRepository, useValue: { create: jest.fn(), findByEmail: jest.fn() } },
  UserService,  // Real service — it will use the mocked UserRepository
],
```

### 4. Cross-Module Dependencies

If the use case injects repositories from other modules, mock those too:

```typescript
providers: [
  UpdateUserConsentUseCase,
  { provide: UserRepository, useValue: { findById: jest.fn() } },
  { provide: UserConsentRepository, useValue: { create: jest.fn() } },
],
```

### 5. Arrange-Act-Assert Pattern

Structure every test with clear phases:

```typescript
it('should ...', async () => {
  // Arrange — set up mocks and inputs
  jest.spyOn(repository, 'findByEmail').mockResolvedValueOnce(null);

  // Act — call the use case
  const result = await useCase.execute('valid@email.com');

  // Assert — verify behavior and results
  expect(repository.findByEmail).toHaveBeenCalledTimes(1);
  expect(repository.create).toHaveBeenCalledTimes(1);
  expect(result.email).toEqual('valid@email.com');
});
```

### 6. Test Both Success and Error Paths

Every use case test suite should cover:

- **Validation errors**: invalid input that triggers domain entity validation (e.g., invalid email format, invalid UUID)
- **Business rule errors**: conditions that violate business logic (e.g., duplicate email, entity not found)
- **Success path**: the happy path where everything works

For error tests, use `rejects.toThrow`:

```typescript
await expect(useCase.execute(invalidInput)).rejects.toThrow(InvalidUserEmailError);
```

### 7. Verify Mock Call Counts

Assert that repository methods are called the expected number of times. This validates the use case's control flow:

```typescript
// If validation fails early, the repository should not be called
expect(repository.create).toHaveBeenCalledTimes(0);

// On success, verify the expected calls happened
expect(repository.findByEmail).toHaveBeenCalledTimes(1);
expect(repository.create).toHaveBeenCalledTimes(1);
```

## Running Unit Tests

```bash
npm run test:unit
```

Configuration: `test/jest-unit.json` — runs all `*.spec.ts` files under `src/`.
