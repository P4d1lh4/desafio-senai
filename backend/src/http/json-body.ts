import {
  HttpException,
  type INestApplication,
  type PipeTransform,
} from '@nestjs/common';
import { json, type NextFunction, type Request, type Response } from 'express';

const INVALID_JSON_MESSAGE = 'O corpo da requisição não é um JSON válido.';
const UNREADABLE_BODY_MESSAGE = 'Não foi possível ler o corpo da requisição.';

interface BodyParserError extends Error {
  type: string;
  status: number;
}

function isBodyParserError(error: unknown): error is BodyParserError {
  return (
    error instanceof Error &&
    'type' in error &&
    typeof error.type === 'string' &&
    'status' in error &&
    typeof error.status === 'number'
  );
}

class UnreadableBody {
  constructor(readonly error: HttpException) {}
}

// Nos pedidos sem corpo (consultas, exclusão e venda), um corpo enviado é ignorado:
// o erro do parser fica guardado no lugar do corpo e só responde na rota que o lê.
function deferBodyError(
  error: unknown,
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  if (!isBodyParserError(error)) {
    next(error);
    return;
  }
  const message =
    error.type === 'entity.parse.failed'
      ? INVALID_JSON_MESSAGE
      : UNREADABLE_BODY_MESSAGE;
  request.body = new UnreadableBody(new HttpException(message, error.status));
  next();
}

class RejectUnreadableBody implements PipeTransform {
  transform(value: unknown): unknown {
    if (value instanceof UnreadableBody) {
      throw value.error;
    }
    return value;
  }
}

export function registerJsonBody(app: INestApplication): void {
  app.use(json(), deferBodyError);
  app.useGlobalPipes(new RejectUnreadableBody());
}
