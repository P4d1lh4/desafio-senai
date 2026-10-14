import { z } from 'zod';

function isSingleOrigin(value: string): boolean {
  return URL.canParse(value) && new URL(value).origin === value;
}

const envSchema = z.object({
  DATABASE_URL: z.url({
    protocol: /^postgres(ql)?$/,
    error:
      'DATABASE_URL deve ser uma URL de conexão PostgreSQL, como postgresql://usuario:senha@localhost:5433/passe.',
  }),
  PORT: z.coerce
    .number({ error: 'PORT deve ser um número inteiro entre 1 e 65535.' })
    .int()
    .min(1)
    .max(65535)
    .default(3000),
  CORS_ORIGIN: z
    .string({
      error:
        'CORS_ORIGIN deve ser uma única origem, como http://localhost:5173, sem barra no final ("*" não é aceito).',
    })
    .refine(isSingleOrigin),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, unknown>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `- ${issue.message}`);
    throw new Error(`Configuração inválida:\n${problems.join('\n')}`);
  }
  return result.data;
}
