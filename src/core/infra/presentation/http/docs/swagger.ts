import { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerCustomOptions,
  SwaggerModule,
} from '@nestjs/swagger';

export const DOCUMENT_TITLE = 'didomi-test-preference-center-service API';
export const DOCUMENT_DESCRIPTION =
  'API for didomi-test-preference-center-service challenge';
export const DOCS_PATH = 'docs';
export const DOCS_OPTIONS: SwaggerCustomOptions = {};

export function setupSwagger(app: INestApplication): void {
  SwaggerModule.setup(
    DOCS_PATH,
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
}
