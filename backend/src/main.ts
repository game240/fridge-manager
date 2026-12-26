import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { AccessCodeGuard } from './access-code.guard';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  app.setGlobalPrefix('api');
  const frontendOrigins = config
    .get<string>('FRONTEND_ORIGINS', config.get<string>('FRONTEND_ORIGIN', 'http://localhost:5173'))
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({ origin: frontendOrigins });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalGuards(new AccessCodeGuard(app.get(Reflector), config));
  await app.listen(config.get<number>('PORT', 3000));
}
bootstrap();

