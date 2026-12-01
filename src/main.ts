import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { setupSwagger } from './swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('/api', { exclude: ['health/live', 'health/ready'] });
  app.enableShutdownHooks();
  setupSwagger(app);

  const port = app.get(ConfigService).getOrThrow<number>('PORT');

  await app.listen(port);
}
void bootstrap();
