---
name: new-module
description: Create a new module following the project's Clean Architecture pattern.
---

# Skill: Creating a New Module

This skill provides a step-by-step guide for creating a new module following the project's Clean Architecture pattern.

## Directory Structure

Create the following directory tree for a module named `<module>`:

```
src/<module>/
├── <module>.module.ts
├── domain/
│   ├── entities/
│   │   └── <entity>.entity.ts
│   ├── errors/
│   │   └── errors.ts
│   ├── repositories/
│   │   └── <entity>.repository.ts
│   └── services/                    # Optional, only if needed
│       └── <entity>.service.ts
├── application/
│   └── usecases/
│       ├── <Action><Entity>.usecase.ts
│       └── <Action><Entity>.usecase.spec.ts
└── infra/
    ├── database/
    │   └── typeorm/
    │       ├── entities/
    │       │   └── <entity>.entity.ts
    │       └── repositories/
    │           └── TypeOrm<Entity>Repository.ts
    └── presentation/
        └── http/
            ├── <module>.controller.ts
            └── dto/
                └── <action>-<entity>.ts
```

## Step-by-Step Guide

### Step 1: Domain Entity

Create `src/<module>/domain/entities/<entity>.entity.ts`:

```typescript
import { DomainError } from '../../../core/shared/helpers/errors';
import { v4 as uuidv4, validate } from 'uuid';

export class MyEntity {
  readonly #id: string;
  #name: string;

  constructor({
    id = uuidv4(),
    name,
  }: {
    id?: string;
    name: string;
  }) {
    this.validateId(id);
    this.validateName(name);

    this.#id = id;
    this.#name = name;
  }

  get id(): string { return this.#id; }
  get name(): string { return this.#name; }

  set name(name: string) {
    this.validateName(name);
    this.#name = name;
  }

  private validateId(id: string): void {
    if (!validate(id)) {
      throw new InvalidIdError(id);
    }
  }

  private validateName(name: string): void {
    if (!name || name.trim().length === 0) {
      throw new InvalidNameError(name);
    }
  }
}
```

Key patterns:
- Use `#` private fields (ES private syntax)
- Auto-generate UUID if not provided
- Validate in constructor and setters
- Throw domain errors on invalid input

### Step 2: Domain Errors

Create `src/<module>/domain/errors/errors.ts`:

```typescript
import { DomainError } from '../../../core/shared/helpers/errors';

export class InvalidNameError extends DomainError {
  constructor(name: string) {
    super(`The name ${name} is invalid.`);
  }
}

export class EntityNotFoundError extends DomainError {
  constructor(id: string) {
    super(`The entity with id ${id} was not found.`);
  }
}
```

### Step 3: Repository Interface

Create `src/<module>/domain/repositories/<entity>.repository.ts`:

```typescript
import { MyEntity } from '../entities/<entity>.entity';

export interface MyEntityRepository {
  create(entity: MyEntity): Promise<void>;
  findById(id: string): Promise<MyEntity | null>;
  delete(id: string): Promise<void>;
}

// Symbol for DI — this is the injection token
export const MyEntityRepository = Symbol('MyEntityRepository');
```

The interface and Symbol share the same name. TypeScript allows this because they exist in different namespaces (type vs value).

### Step 4: Use Case

Create `src/<module>/application/usecases/Create<Entity>.usecase.ts`:

```typescript
import { Inject, Injectable } from '@nestjs/common';
import { UseCase } from '../../../core/shared/helpers/usecase';
import { MyEntityRepository } from '../../domain/repositories/<entity>.repository';
import { MyEntity } from '../../domain/entities/<entity>.entity';

@Injectable()
export class CreateMyEntityUseCase implements UseCase {
  constructor(
    @Inject(MyEntityRepository)
    private readonly repository: MyEntityRepository,
  ) {}

  async execute(name: string): Promise<MyEntity> {
    const entity = new MyEntity({ name });
    await this.repository.create(entity);
    return entity;
  }
}
```

### Step 5: TypeORM Persistence Entity

Create `src/<module>/infra/database/typeorm/entities/<entity>.entity.ts`:

```typescript
import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('my_table_name')
export class MyEntityTypeOrmEntity {
  @PrimaryColumn()
  id: string;

  @Column()
  name: string;
}
```

This is separate from the domain entity. It's a flat data model for the database.

### Step 6: TypeORM Repository Implementation

Create `src/<module>/infra/database/typeorm/repositories/TypeOrm<Entity>Repository.ts`:

```typescript
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MyEntityRepository } from '../../../../domain/repositories/<entity>.repository';
import { MyEntityTypeOrmEntity } from '../entities/<entity>.entity';
import { MyEntity } from '../../../../domain/entities/<entity>.entity';

export class TypeOrmMyEntityRepository implements MyEntityRepository {
  constructor(
    @InjectRepository(MyEntityTypeOrmEntity)
    private readonly repository: Repository<MyEntityTypeOrmEntity>,
  ) {}

  async create(entity: MyEntity): Promise<void> {
    const ormEntity = this.repository.create({ id: entity.id, name: entity.name });
    await this.repository.save(ormEntity);
  }

  async findById(id: string): Promise<MyEntity | null> {
    const result = await this.repository.findOne({ where: { id } });
    return result ? new MyEntity({ id: result.id, name: result.name }) : null;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
```

### Step 7: DTOs

Create `src/<module>/infra/presentation/http/dto/create-<entity>.ts`:

```typescript
import { ApiProperty } from '@nestjs/swagger';

export class CreateMyEntityRequest {
  @ApiProperty({ type: 'string', description: 'Entity name', example: 'My Entity' })
  name: string;
}

export class CreateMyEntityResponse {
  @ApiProperty({ type: 'string', description: 'Entity id', example: 'b7c0a2ee-...' })
  id: string;

  @ApiProperty({ type: 'string', description: 'Entity name', example: 'My Entity' })
  name: string;
}
```

### Step 8: Controller

Create `src/<module>/infra/presentation/http/<module>.controller.ts`:

```typescript
import { Body, Controller, Post, UseFilters } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { DomainErrorToHttpExceptionFilter } from '../../../../core/infra/presentation/http/filters/domain-error-to-http-exception.filter';
import { CreateMyEntityUseCase } from '../../../application/usecases/CreateMyEntity.usecase';
import { CreateMyEntityRequest, CreateMyEntityResponse } from './dto/create-my-entity';

@UseFilters(DomainErrorToHttpExceptionFilter)
@Controller('my-entities')
export class MyEntityController {
  constructor(private readonly createUseCase: CreateMyEntityUseCase) {}

  @Post()
  @ApiResponse({ status: 201, type: CreateMyEntityResponse })
  async create(@Body() body: CreateMyEntityRequest): Promise<CreateMyEntityResponse> {
    const entity = await this.createUseCase.execute(body.name);
    return { id: entity.id, name: entity.name };
  }
}
```

### Step 9: NestJS Module

Create `src/<module>/<module>.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MyEntityTypeOrmEntity } from './infra/database/typeorm/entities/<entity>.entity';
import { MyEntityController } from './infra/presentation/http/<module>.controller';
import { CreateMyEntityUseCase } from './application/usecases/CreateMyEntity.usecase';
import { MyEntityRepository } from './domain/repositories/<entity>.repository';
import { TypeOrmMyEntityRepository } from './infra/database/typeorm/repositories/TypeOrmMyEntityRepository';

@Module({
  imports: [TypeOrmModule.forFeature([MyEntityTypeOrmEntity])],
  controllers: [MyEntityController],
  providers: [
    CreateMyEntityUseCase,
    {
      provide: MyEntityRepository,
      useClass: TypeOrmMyEntityRepository,
    },
  ],
  exports: [{ provide: MyEntityRepository, useClass: TypeOrmMyEntityRepository }],
})
export class MyEntityModule {}
```

### Step 10: Register in AppModule

Add the module to `src/core/app.module.ts`:

```typescript
imports: [
  // ... existing imports
  MyEntityModule,
],
```

### Step 11: Register Domain Errors in HTTP Filter

Update `src/core/infra/presentation/http/filters/domain-error-to-http-exception.filter.ts`:

1. Import the new error classes
2. Add cases to `transformError()`:

```typescript
case InvalidNameError:
  return new HttpException({ message: exception.message }, 422);

case EntityNotFoundError:
  return new HttpException({ message: exception.message }, 404);
```

### Step 12: Create Database Migration

```bash
pnpm migration:create src/core/database/typeorm/migrations/CreateMyEntityTable
```

Then implement the `up` and `down` methods with raw SQL.

### Step 13: Update Test Infrastructure

In `test/helpers.ts`, add the new entity and module:

```typescript
import { MyEntityTypeOrmEntity } from '../src/<module>/infra/database/typeorm/entities/<entity>.entity';
import { MyEntityModule } from '../src/<module>/<module>.module';

export const TEST_METADATA = {
  imports: [
    // ... existing
    entities: [..., MyEntityTypeOrmEntity],
    // ... existing modules
    MyEntityModule,
  ],
};
```

### Step 14: Write Tests

1. Unit test for the use case: see the `unit-testing-usecases` skill
2. E2E test for the endpoints: see the `integration-testing` skill
