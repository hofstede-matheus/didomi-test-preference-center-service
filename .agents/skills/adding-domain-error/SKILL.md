---
name: adding-domain-error
description: Create a new domain error and register it in the HTTP exception filter.
---

# Skill: Adding a Domain Error

This skill teaches how to create a new domain error and register it in the HTTP exception filter.

## Step 1: Create the Error Class

Add the error to the module's error file at `src/<module>/domain/errors/errors.ts`:

```typescript
import { DomainError } from '../../../core/shared/helpers/errors';

export class MyNewError extends DomainError {
  constructor(value: string) {
    super(`Descriptive error message: ${value}.`);
  }
}
```

All domain errors extend `DomainError` from `src/core/shared/helpers/errors.ts`.

## Step 2: Throw the Error

Use the error in domain entities, domain services, or use cases:

```typescript
// In a domain entity constructor/method
if (!isValid(input)) {
  throw new MyNewError(input);
}

// In a use case
const entity = await this.repository.findById(id);
if (!entity) {
  throw new EntityNotFoundError(id);
}
```

## Step 3: Register in the HTTP Exception Filter

Update `src/core/infra/presentation/http/filters/domain-error-to-http-exception.filter.ts`:

1. Import the error:

```typescript
import { MyNewError } from '../../../../../<module>/domain/errors/errors';
```

2. Add a case in the `transformError()` switch statement:

```typescript
case MyNewError:
  return new HttpException({ message: exception.message }, <status_code>);
```

## HTTP Status Code Guide

| Scenario | Status Code |
|----------|-------------|
| Validation error (invalid format, missing field) | 422 |
| Entity not found | 404 |
| Duplicate / already exists | 422 |
| Conflict (concurrent modification) | 409 |
| Unauthorized / forbidden | 401 / 403 |

## Existing Examples

Reference the existing error registrations in the filter:

```typescript
case InvalidUserEmailError:
  return new HttpException({ message: exception.message }, 422);

case UserNotFoundError:
  return new HttpException({ message: exception.message }, 404);

case UserEmailAlreadyExistsError:
  return new HttpException({ message: exception.message }, 422);
```

## Checklist

1. Error class created in `src/<module>/domain/errors/errors.ts`
2. Error extends `DomainError`
3. Error is thrown in the appropriate domain/application code
4. Error is imported and registered in the exception filter with correct HTTP status
5. E2E tests verify the correct HTTP status is returned

An unregistered domain error fails `domain-error-to-http-exception.filter.spec.ts`.
