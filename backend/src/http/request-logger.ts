import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');

export function logRequest(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  response.on('finish', () => {
    logger.log(
      `${request.method} ${request.originalUrl} ${response.statusCode}`,
    );
  });
  next();
}
