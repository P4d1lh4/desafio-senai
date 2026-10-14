import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiQuery, type SchemaObject } from '@nestjs/swagger';
import { z } from 'zod';

function openApiSchemaOf(schema: z.ZodType): SchemaObject {
  return z.toJSONSchema(schema, {
    io: 'input',
    target: 'openapi-3.0',
    unrepresentable: 'any',
  }) as SchemaObject;
}

export function ApiZodBody(schema: z.ZodType): MethodDecorator {
  return ApiBody({ schema: openApiSchemaOf(schema) });
}

export function ApiZodQuery<Shape extends Record<string, z.ZodType>>(
  schema: z.ZodObject<Shape>,
): MethodDecorator {
  return applyDecorators(
    ...Object.entries<z.ZodType>(schema.shape).map(([name, field]) =>
      ApiQuery({ name, required: false, schema: openApiSchemaOf(field) }),
    ),
  );
}
