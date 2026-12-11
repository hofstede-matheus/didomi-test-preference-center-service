---
name: adding-endpoint
description: Add a new endpoint to an existing module without creating a whole new module.
---

# Skill: Adding an Endpoint to an Existing Module

This skill teaches how to add a new endpoint to an existing module without creating a whole new module.

## Overview

Adding an endpoint involves: use case, DTO(s), controller method, module registration, and tests.

## Step 1: Create the Use Case

Create `src/<module>/application/usecases/<Action><Entity>.usecase.ts`:

```typescript
import { Inject, Injectable } from '@nestjs/common';
import { UseCase } from '../../../core/shared/helpers/usecase';
import { MyRepository } from '../../domain/repositories/my.repository';

@Injectable()
export class GetMyEntityUseCase implements UseCase {
  constructor(
    @Inject(MyRepository)
    private readonly repository: MyRepository,
  ) {}

  async execute(id: string): Promise<MyEntity> {
    const entity = await this.repository.findById(id);
    if (!entity) {
      throw new EntityNotFoundError(id);
    }
    return entity;
  }
}
```

## Step 2: Add Repository Methods (if needed)

If the use case needs a new data access pattern:

1. Add the method to the domain repository interface:

```typescript
// src/<module>/domain/repositories/my.repository.ts
export interface MyRepository {
  // ... existing methods
  findByName(name: string): Promise<MyEntity | null>;  // new method
}
```

2. Implement it in the TypeORM repository:

```typescript
// src/<module>/infra/database/typeorm/repositories/TypeOrmMyRepository.ts
async findByName(name: string): Promise<MyEntity | null> {
  const result = await this.repository.findOne({ where: { name } });
  return result ? new MyEntity({ id: result.id, name: result.name }) : null;
}
```

## Step 3: Create DTOs

Create `src/<module>/infra/presentation/http/dto/<action>-<entity>.ts`:

```typescript
import { ApiProperty } from '@nestjs/swagger';

export class GetMyEntityRequest {
  @ApiProperty({ type: 'string', description: 'Entity id', example: 'b7c0a2ee-...' })
  id: string;
}

export class GetMyEntityResponse {
  @ApiProperty({ type: 'string', description: 'Entity id', example: 'b7c0a2ee-...' })
  id: string;

  @ApiProperty({ type: 'string', description: 'Entity name', example: 'Example' })
  name: string;
}
```

See `src/core/infra/presentation/http/agents.md` for detailed DTO annotation patterns.

## Step 4: Add Controller Method

Add the new method to the existing controller:

```typescript
@Get(':id')
@ApiResponse({ status: 200, type: GetMyEntityResponse })
async get(@Param() params: GetMyEntityRequest): Promise<GetMyEntityResponse> {
  const entity = await this.getUseCase.execute(params.id);
  return { id: entity.id, name: entity.name };
}
```

Inject the new use case in the controller constructor:

```typescript
constructor(
  private readonly createUseCase: CreateMyEntityUseCase,
  private readonly getUseCase: GetMyEntityUseCase,  // Add this
) {}
```

## Step 5: Register the Use Case in the Module

Add the use case to the module's `providers` array:

```typescript
// src/<module>/<module>.module.ts
@Module({
  providers: [
    CreateMyEntityUseCase,
    GetMyEntityUseCase,  // Add this
    // ... other providers
  ],
})
```

## Step 6: Register New Domain Errors (if any)

If the use case introduces new domain errors, register them in the exception filter. See the `adding-domain-error` skill.

## Step 7: Write Unit Test

Create `src/<module>/application/usecases/<Action><Entity>.usecase.spec.ts`. See the `unit-testing-usecases` skill for the full pattern.

Quick checklist:
- Mock the repository methods the use case calls
- Test the success path
- Test error paths (invalid input, entity not found, etc.)
- Verify mock call counts

## Step 8: Write E2E Test

Add test cases to the existing `test/<module>.e2e-spec.ts` file (or create a new one). See the `integration-testing` skill for the full pattern.

Quick checklist:
- Test successful request with expected status code
- Test invalid input returns 422
- Test not-found returns 404
- Test complete workflows (create -> get -> verify)

## Checklist Summary

1. Use case created with `@Injectable()` and `UseCase` interface
2. Repository methods added if needed (interface + TypeORM implementation)
3. Request/Response DTOs with `@ApiProperty` decorators
4. Controller method with HTTP decorator + `@ApiResponse`
5. Use case injected in controller constructor
6. Use case registered in module providers
7. New domain errors registered in exception filter (if any)
8. Unit test for the use case
9. E2E test for the endpoint
