import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { ProblemDetailsFilter } from './common/problem-details.filter';

/** Shared HTTP pipeline, used by main.ts and by integration tests. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api', {
    // Android and iOS only look for these at the domain root.
    exclude: ['.well-known/assetlinks.json', '.well-known/apple-app-site-association'],
  });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new ProblemDetailsFilter());
}
