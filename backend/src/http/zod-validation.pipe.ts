import { BadRequestException, type PipeTransform } from '@nestjs/common';
import { z } from 'zod';

const portugueseMessages = z.locales.ptBR().localeError;

function describeIssue(issue: z.core.$ZodIssue): string {
  const field = issue.path.map(String).join('.');
  return field === '' ? issue.message : `${field}: ${issue.message}`;
}

export class ZodValidationPipe<
  Schema extends z.ZodType,
> implements PipeTransform<unknown, z.output<Schema>> {
  constructor(private readonly schema: Schema) {}

  transform(value: unknown): z.output<Schema> {
    const result = this.schema.safeParse(value, { error: portugueseMessages });
    if (!result.success) {
      throw new BadRequestException(result.error.issues.map(describeIssue));
    }
    return result.data;
  }
}
