import { parseEnv } from './env';

const validEnv = {
  DATABASE_URL: 'postgresql://postgres:postgres@localhost:5433/passe',
  CORS_ORIGIN: 'http://localhost:5173',
};

describe('parseEnv', () => {
  it('usa a porta 3000 quando PORT não é informada', () => {
    expect(parseEnv(validEnv)).toEqual({ ...validEnv, PORT: 3000 });
  });

  it('converte PORT para número', () => {
    expect(parseEnv({ ...validEnv, PORT: '8080' })).toEqual({
      ...validEnv,
      PORT: 8080,
    });
  });

  it.each(['abc', '0', '70000', '30.5'])('recusa PORT=%s', (port) => {
    expect(() => parseEnv({ ...validEnv, PORT: port })).toThrow(
      'PORT deve ser um número inteiro entre 1 e 65535.',
    );
  });

  it.each([undefined, '', 'mysql://root@localhost/passe'])(
    'recusa DATABASE_URL=%s',
    (databaseUrl) => {
      expect(() =>
        parseEnv({ ...validEnv, DATABASE_URL: databaseUrl }),
      ).toThrow('DATABASE_URL deve ser uma URL de conexão PostgreSQL');
    },
  );

  it.each([
    undefined,
    '*',
    'http://localhost:5173/',
    'http://localhost:5173,http://localhost:4173',
  ])('recusa CORS_ORIGIN=%s', (corsOrigin) => {
    expect(() => parseEnv({ ...validEnv, CORS_ORIGIN: corsOrigin })).toThrow(
      'CORS_ORIGIN deve ser uma única origem',
    );
  });
});
