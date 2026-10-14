import type { INestApplication, NestApplicationOptions } from '@nestjs/common';
import { HttpErrorFilter } from './http/http-error.filter';
import { registerJsonBodyParser } from './http/json-body';

export const appOptions: NestApplicationOptions = { bodyParser: false };

export function configureApp(app: INestApplication): void {
  registerJsonBodyParser(app);
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new HttpErrorFilter());
}
