import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { DomainError, type DomainErrorKind } from '../domain/errors';
import { uniqueViolationMessage } from '../prisma/unique-violation';

const INTERNAL_ERROR_MESSAGE =
  'Erro interno do servidor. Tente novamente mais tarde.';
const ROUTE_NOT_FOUND_MESSAGE = 'Rota não encontrada.';
const FALLBACK_MESSAGE = 'Não foi possível processar a requisição.';

const STATUS_BY_DOMAIN_ERROR: Readonly<Record<DomainErrorKind, HttpStatus>> = {
  invalid: HttpStatus.BAD_REQUEST,
  not_found: HttpStatus.NOT_FOUND,
  conflict: HttpStatus.CONFLICT,
};

interface ClientError {
  status: number;
  message: string;
}

function isClientError(exception: unknown): exception is HttpException {
  return exception instanceof HttpException && exception.getStatus() < 500;
}

function messageOf(exception: HttpException, request: Request): string {
  // Sem rota casada, o 404 vem do handler padrão do Nest, com texto em inglês.
  if (exception instanceof NotFoundException && request.route === undefined) {
    return ROUTE_NOT_FOUND_MESSAGE;
  }
  const response = exception.getResponse();
  const message =
    typeof response === 'object' && 'message' in response
      ? response.message
      : response;
  const text = Array.isArray(message) ? message.join('; ') : message;
  return typeof text === 'string' && text.trim() !== ''
    ? text
    : FALLBACK_MESSAGE;
}

function asClientError(
  exception: unknown,
  request: Request,
): ClientError | null {
  if (exception instanceof DomainError) {
    return {
      status: STATUS_BY_DOMAIN_ERROR[exception.kind],
      message: exception.message,
    };
  }
  const uniqueConflict = uniqueViolationMessage(exception);
  if (uniqueConflict !== null) {
    return { status: HttpStatus.CONFLICT, message: uniqueConflict };
  }
  if (isClientError(exception)) {
    return {
      status: exception.getStatus(),
      message: messageOf(exception, request),
    };
  }
  return null;
}

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();

    const clientError = asClientError(exception, http.getRequest<Request>());
    if (clientError !== null) {
      response
        .status(clientError.status)
        .json({ message: clientError.message });
      return;
    }

    this.logUnexpected(exception);
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    response.status(status).json({ message: INTERNAL_ERROR_MESSAGE });
  }

  private logUnexpected(exception: unknown): void {
    if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    } else {
      this.logger.error(String(exception));
    }
  }
}
