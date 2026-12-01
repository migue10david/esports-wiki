import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('/api', { exclude: ['health/live', 'health/ready'] });
  app.enableShutdownHooks();

  const port = app.get(ConfigService).getOrThrow<number>('PORT');

  await app.listen(port);
}
void bootstrap();
