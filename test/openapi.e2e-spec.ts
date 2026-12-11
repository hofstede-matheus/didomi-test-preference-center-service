import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { connectionSource } from '../ormconfig-test';
import { setupSwagger } from '../src/core/infra/presentation/http/docs/swagger';
import { TEST_METADATA } from './helpers';

const httpMethods = new Set(['get', 'post', 'put', 'patch', 'delete']);

describe('openapi', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    await connectionSource.initialize();

    const moduleFixture: TestingModule =
      await Test.createTestingModule(TEST_METADATA).compile();

    app = moduleFixture.createNestApplication();
    setupSwagger(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await connectionSource.destroy();
  });

  it('documents every route and its responses', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    const document = response.body as {
      paths: Record<string, Record<string, { responses?: object }>>;
    };
    const operations: string[] = [];
    for (const [path, methods] of Object.entries(document.paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        if (!httpMethods.has(method)) continue;
        expect(Object.keys(operation.responses ?? {}).length).toBeGreaterThan(
          0,
        );
        operations.push(`${method.toUpperCase()} ${path}`);
      }
    }

    expect(operations.sort()).toEqual([
      'DELETE /users/{id}',
      'GET /users/{id}',
      'POST /events',
      'POST /users',
    ]);
  });
});
