# API Documentation & Swagger Guide

This document explains how controllers and DTOs should use annotations to provide Swagger/OpenAPI documentation.

## Swagger Setup

Swagger is bootstrapped in `src/main.ts` using NestJS Swagger module:

```typescript
SwaggerModule.setup(
  DOCS_PATH,        // '/docs'
  app,
  SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle(DOCUMENT_TITLE)
      .setDescription(DOCUMENT_DESCRIPTION)
      .build(),
  ),
  DOCS_OPTIONS,
);
```

Configuration constants live in `src/core/infra/presentation/http/docs/swagger.ts`.

Access the docs at: `http://localhost:3000/docs`
OpenAPI JSON spec at: `http://localhost:3000/docs-json`

## Controller Annotations

### Required Decorators

Every controller must have:

1. **`@UseFilters(DomainErrorToHttpExceptionFilter)`** — at class level, catches domain errors and maps them to HTTP responses
2. **`@Controller('resource-name')`** — defines the route prefix

A handler without `@ApiResponse` fails the `controller-method-has-api-response` ast-grep rule.

```typescript
@UseFilters(DomainErrorToHttpExceptionFilter)
@Controller('users')
export class UserController { ... }
```

### Method Decorators

Each endpoint method needs:

1. **HTTP method decorator**: `@Get()`, `@Post()`, `@Delete()`, `@Put()`, `@Patch()`
   - With path params: `@Get(':id')`
2. **`@ApiResponse`**: Documents the response in Swagger

```typescript
@Post()
@ApiResponse({ status: 201, type: CreateUserResponse })
async create(@Body() body: CreateUserRequest): Promise<CreateUserResponse> { ... }

@Get(':id')
@ApiResponse({ status: 200, type: GetUserResponse })
async get(@Param() params: GetUserRequest): Promise<GetUserResponse> { ... }

@Delete(':id')
@ApiResponse({ status: 200 })
async delete(@Param() params: DeleteUserRequest): Promise<void> { ... }
```

### Parameter Decorators

- **`@Body()`** — for POST/PUT/PATCH request bodies
- **`@Param()`** — for URL path parameters (e.g., `:id`)

## DTO Annotations

DTOs are plain classes (not interfaces) so Swagger can introspect them via reflection.

### `@ApiProperty` — Required on Every Field

Every field in request and response DTOs must be decorated with `@ApiProperty`:

```typescript
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserRequest {
  @ApiProperty({
    type: 'string',
    description: 'User email',
    example: 'valid@email.com',
  })
  email: string;
}
```

### Property Types

**Primitive fields:**

```typescript
@ApiProperty({
  type: 'string',
  description: 'User id',
  example: 'b7c0a2ee-e4d7-4d2a-bc4a-7908f1de7731',
})
id: string;
```

**Boolean fields:**

```typescript
@ApiProperty({
  type: 'boolean',
  description: 'Whether consent is enabled',
  example: true,
})
enabled: boolean;
```

**Array/nested fields:**

For arrays of objects, use the `items` property with inline type definitions:

```typescript
@ApiProperty({
  type: 'array',
  items: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        description: 'Consent id',
        example: 'email_notifications',
      },
      enabled: {
        type: 'boolean',
        description: 'Consent enabled',
        example: true,
      },
    },
  },
  description: 'User consents',
})
consents: IUserConsent[];
```

## DTO File Organization

- One file per operation: `create-user.ts`, `get-user.ts`, `delete-user.ts`
- Location: `src/<module>/infra/presentation/http/dto/`
- Each file exports a request class and optionally a response class
- File naming: `<action>-<entity>.ts` in kebab-case

## Controller Pattern

Controllers are thin. They:
1. Receive input via parameter decorators (`@Body`, `@Param`)
2. Call the appropriate use case
3. Map the domain entity to a response DTO
4. Return the response

```typescript
@Post()
@ApiResponse({ status: 201, type: CreateUserResponse })
async create(@Body() body: CreateUserRequest): Promise<CreateUserResponse> {
  const user = await this.createUserUseCase.execute(body.email);
  return {
    id: user.id,
    email: user.email,
    consents: user.consents.map((consent) => ({
      id: consent.id,
      enabled: consent.enabled,
    })),
  };
}
```

No business logic in controllers. The controller's only job is input parsing and output formatting.
