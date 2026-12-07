import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import type { AppConfig } from './config/configuration';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  const config = app.get(ConfigService);
  const env = config.getOrThrow<string>('env');

  app.useLogger(app.get(Logger));
  app.set('trust proxy', 1); // correct client IP behind a load balancer for rate limiting
  app.use(helmet());
  const origins = config.get<AppConfig['corsOrigins']>('corsOrigins') ?? [];
  app.enableCors({ origin: origins.length ? origins : false, credentials: true });
  configureApp(app);
  app.enableShutdownHooks();

  if (env !== 'production') {
    const doc = new DocumentBuilder()
      .setTitle('Smart Expense Tracker API')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));
  }

  await app.listen(config.getOrThrow<number>('port'));
}
bootstrap();
