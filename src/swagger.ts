import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ACCESS_TOKEN_COOKIE } from './auth/auth.constants';

export const DOCS_PATH = 'docs';

/**
 * Serves the OpenAPI document and the Swagger UI. Kept in its own function so
 * the e2e suite can exercise the same configuration the server ships with.
 */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Esports Wiki API')
    .setDescription('CRUD API for the esports wiki entities.')
    .setVersion('1.0.0')
    .addCookieAuth(ACCESS_TOKEN_COOKIE)
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup(DOCS_PATH, app, document);
}
