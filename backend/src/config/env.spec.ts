import { parseEnv } from './env';

const DATABASE_URL = 'postgresql://postgres:postgres@localhost:5433/passe';

describe('parseEnv', () => {
  it('usa a porta 3000 quando PORT não é informada', () => {
    expect(parseEnv({ DATABASE_URL })).toEqual({ DATABASE_URL, PORT: 3000 });
  });

  it('converte PORT para número', () => {
    expect(parseEnv({ DATABASE_URL, PORT: '8080' })).toEqual({
      DATABASE_URL,
      PORT: 8080,
    });
  });

  it.each(['abc', '0', '70000', '30.5'])('recusa PORT=%s', (port) => {
    expect(() => parseEnv({ DATABASE_URL, PORT: port })).toThrow(
      'PORT deve ser um número inteiro entre 1 e 65535.',
    );
  });

  it.each([undefined, '', 'mysql://root@localhost/passe'])(
    'recusa DATABASE_URL=%s',
    (databaseUrl) => {
      expect(() => parseEnv({ DATABASE_URL: databaseUrl })).toThrow(
        'DATABASE_URL deve ser uma URL de conexão PostgreSQL',
      );
    },
  );
});
