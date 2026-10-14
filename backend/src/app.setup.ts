import type { INestApplication, NestApplicationOptions } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Env } from './config/env';
import { HttpErrorFilter } from './http/http-error.filter';
import { registerJsonBodyParser } from './http/json-body';
import { logRequest } from './http/request-logger';

export const appOptions: NestApplicationOptions = { bodyParser: false };

export function configureApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  // Vem antes do CORS e do parser para que preflights e JSON inválido também sejam registrados.
  app.use(logRequest);
  // Em lista, o cors só envia Access-Control-Allow-Origin se a origem do pedido conferir.
  app.enableCors({ origin: [config.get('CORS_ORIGIN', { infer: true })] });
  registerJsonBodyParser(app);
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new HttpErrorFilter());

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('Passe API').build(),
  );
  SwaggerModule.setup('api/docs', app, document);
}
