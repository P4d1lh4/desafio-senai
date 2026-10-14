import { parseEnv } from './env';

describe('parseEnv', () => {
  it('usa a porta 3000 quando PORT não é informada', () => {
    expect(parseEnv({})).toEqual({ PORT: 3000 });
  });

  it('converte PORT para número', () => {
    expect(parseEnv({ PORT: '8080' })).toEqual({ PORT: 8080 });
  });

  it.each(['abc', '0', '70000', '30.5'])('recusa PORT=%s', (port) => {
    expect(() => parseEnv({ PORT: port })).toThrow(
      'PORT deve ser um número inteiro entre 1 e 65535.',
    );
  });
});
