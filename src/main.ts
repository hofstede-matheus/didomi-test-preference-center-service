import { NestFactory } from '@nestjs/core';
import { AppModule } from './core/app.module';
import { setupSwagger } from './core/infra/presentation/http/docs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setupSwagger(app);
  await app.listen(process.env.API_PORT ?? 3000);
}
void bootstrap();
