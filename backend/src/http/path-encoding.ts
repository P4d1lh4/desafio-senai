import { NotFoundException } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

function hasValidPercentEncoding(path: string): boolean {
  try {
    decodeURIComponent(path);
    return true;
  } catch {
    return false;
  }
}

export function rejectMalformedPath(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  next(
    hasValidPercentEncoding(request.path) ? undefined : new NotFoundException(),
  );
}
