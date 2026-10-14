import { HttpException, type INestApplication } from '@nestjs/common';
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

function toHttpException(
  error: unknown,
  _request: Request,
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
  next(new HttpException(message, error.status));
}

export function registerJsonBodyParser(app: INestApplication): void {
  app.use(json(), toHttpException);
}
