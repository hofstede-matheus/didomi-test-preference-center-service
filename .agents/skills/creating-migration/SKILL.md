---
name: creating-migration
description: Create database migrations following the project's conventions.
---

# Skill: Creating a TypeORM Migration

This skill teaches how to create database migrations following the project's conventions.

## Step 1: Generate the Migration File

```bash
pnpm migration:create src/core/database/typeorm/migrations/<MigrationName>
```

Example:

```bash
pnpm migration:create src/core/database/typeorm/migrations/CreateProductsTable
```

This generates a file like `src/core/database/typeorm/migrations/1737920694807-CreateProductsTable.ts` with a timestamp prefix.

## Step 2: Implement Up and Down

Edit the generated file. Use raw SQL via `queryRunner.query()`:

```typescript
import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProductsTable1737920694807 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "products" (
        "id" uuid PRIMARY KEY,
        "name" text NOT NULL,
        "price" numeric(10, 2) NOT NULL,
        "created_at" timestamp DEFAULT now()
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE "products"
    `);
  }
}
```

## Rules

- Always implement both `up` (apply) and `down` (revert)
- Use raw SQL — this project does not use TypeORM's schema builder
- Quote table names with special characters: `"users-consents"`
- Use `uuid` type for primary keys
- Use `text` for string columns (not `varchar`)

## Existing Migration Examples

- `src/core/database/typeorm/migrations/1737920694807-CreateUsersTable.ts` — simple table
- `src/core/database/typeorm/migrations/1737970370736-CreateUsersConsentsTable.ts` — table with foreign keys

## Migration Location

All migrations live in `src/core/database/typeorm/migrations/`.

## Running Migrations

Migrations run automatically on application startup (`migrationsRun: true` in the TypeORM config). You can also run them manually:

```bash
pnpm migration:up     # Apply pending migrations
pnpm migration:down   # Revert last migration
```

## Common Operations

**Add a column:**

```sql
ALTER TABLE "products" ADD COLUMN "description" text;
```

**Create an index:**

```sql
CREATE INDEX "idx_products_name" ON "products" ("name");
```

**Add a foreign key:**

```sql
ALTER TABLE "orders" ADD CONSTRAINT "fk_orders_user"
  FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE;
```
