import {
  jsonWithLiteral,
  MEIA_LUA,
  omit,
  playerWithOverall,
  type PlayerBody,
} from '../support/factories';
import { api, expectJsonContentType, expectLocation } from '../support/http';
import { id, num, obj, str } from '../support/json';
import { expectRefusal, expectRefusalBody, observe } from '../support/refusal';
import { createPlayerId, getPlayer, setCondition } from '../support/world';

const BAD_IDS = ['abc', '0', '-1', '1.5', '01', '2147483648'];

const playerCount = observe.players('limit=1');

const refusedPlayer = (body: unknown) =>
  expectRefusal(400, () => api.post('/players', body), playerCount);

async function acceptedPlayer(body: unknown) {
  const response = await api.post('/players', body);
  expect(response.status).toBe(201);
  return obj(response.body);
}

const meiaLua = (
  changes: Record<string, unknown>,
): Record<string, unknown> => ({
  ...MEIA_LUA,
  ...changes,
});

const without = (field: keyof PlayerBody) => omit(MEIA_LUA, field);

describe('B02 códigos de erro e convenções (V1, V8, V9, Convenções da API)', () => {
  it('Convenções: com o banco recém-criado, GET /players responde 200 com data vazio e meta zerado', async () => {
    const response = await api.get('/players');
    expect(response.status).toBe(200);
    expectJsonContentType(response);
    expect(response.body).toMatchObject({
      data: [],
      meta: { page: 1, limit: 10, total_items: 0, total_pages: 0 },
    });
  });

  it.each(['/clubs', '/matches', '/standings'])(
    'Convenções: antes de qualquer clube, GET %s responde 200 com um array vazio',
    async (path) => {
      const response = await api.get(path);
      expect(response.status).toBe(200);
      expectJsonContentType(response);
      expect(response.body).toEqual([]);
    },
  );

  it.each(['{"name": ', '{"name": "Meia Lua",}', 'name=Meia Lua'])(
    'V1: corpo que não é JSON válido (%s) responde 400 com message e Content-Type JSON, sem gravar',
    async (raw) => {
      const response = await expectRefusal(
        400,
        () => api.raw('POST', '/players', raw),
        playerCount,
      );
      expectJsonContentType(response);
    },
  );

  it('V8: caminho fora do enunciado responde 404 com message em JSON', async () => {
    const response = await api.get('/inexistente');
    expectRefusalBody(response, 404);
    expectJsonContentType(response);
  });

  it.each(BAD_IDS)(
    'V8: id fora do formato (%s) conta como inexistente em GET /players/{id}',
    async (badId) => {
      const response = await api.get(`/players/${badId}`);
      expectRefusalBody(response, 404);
      expectJsonContentType(response);
    },
  );

  it.each(BAD_IDS)(
    'V8: id fora do formato (%s) conta como inexistente em GET /clubs/{id}',
    async (badId) => {
      const response = await api.get(`/clubs/${badId}`);
      expectRefusalBody(response, 404);
      expectJsonContentType(response);
    },
  );

  it.each(BAD_IDS)(
    'V8: id fora do formato (%s) conta como inexistente em GET /matches/{id}',
    async (badId) => {
      const response = await api.get(`/matches/${badId}`);
      expectRefusalBody(response, 404);
      expectJsonContentType(response);
    },
  );

  it.each(['/players/999999', '/clubs/999999', '/matches/999'])(
    'V8: recurso inexistente em GET %s responde 404 com message em JSON',
    async (path) => {
      const response = await api.get(path);
      expectRefusalBody(response, 404);
      expectJsonContentType(response);
    },
  );

  it('V9: regra de negócio (DOENTE direto para APTO) responde 409 com message em JSON, sem gravar', async () => {
    const playerId = await createPlayerId({
      ...MEIA_LUA,
      name: 'Doente Conflito',
    });
    await setCondition(playerId, 'DOENTE');
    const response = await expectRefusal(
      409,
      () => api.patch(`/players/${playerId}/condition`, { condition: 'APTO' }),
      observe.player(playerId),
    );
    expectJsonContentType(response);
    expect((await getPlayer(playerId)).condition).toBe('DOENTE');
  });

  it('Convenções: respostas de sucesso trazem Content-Type application/json', async () => {
    const response = await api.get('/players?limit=1');
    expect(response.status).toBe(200);
    expectJsonContentType(response);
  });
});

describe('B01 validação do cadastro de jogador (V1 a V6; Limites de cada campo)', () => {
  it.each<[string, unknown]>([
    ['[]', []],
    ['"x"', 'x'],
    ['10', 10],
  ])('V1: corpo %s não é um objeto → 400', async (_label, body) => {
    await refusedPlayer(body);
  });

  it('V2: número enviado como texto ("15") → 400', async () => {
    await refusedPlayer(meiaLua({ agility: '15' }));
    await refusedPlayer(meiaLua({ age: '25' }));
    await refusedPlayer(meiaLua({ pace: '70' }));
  });

  it('V2: inteiro com parte fracionária (50.5) → 400', async () => {
    await refusedPlayer(meiaLua({ agility: 50.5 }));
  });

  it('V2: 50.0 vale 50 e é aceito', async () => {
    const raw = jsonWithLiteral(
      { ...MEIA_LUA, name: 'Agilidade Inteira' },
      'agility',
      '50.0',
    );
    expect(raw).toContain('"agility":50.0');
    const response = await api.raw('POST', '/players', raw);
    expect(response.status).toBe(201);
    expect(obj(response.body).agility).toBe(50);
  });

  it('V4: "  Meia   Zeta " é gravado como "Meia Zeta"', async () => {
    const player = await acceptedPlayer(meiaLua({ name: '  Meia   Zeta ' }));
    expect(player.name).toBe('Meia Zeta');
    expect((await getPlayer(id(player.id))).name).toBe('Meia Zeta');
  });

  it.each([
    ['tabulação', 'Meia\tZeta'],
    ['quebra de linha', 'Meia\nZeta'],
  ])('V4: caractere de controle no nome (%s) → 400', async (_label, name) => {
    await refusedPlayer(meiaLua({ name }));
  });

  it('V4: nome que fica vazio depois de tirar os espaços conta como ausente → 400', async () => {
    await refusedPlayer(meiaLua({ name: '   ' }));
    await refusedPlayer(meiaLua({ name: '' }));
  });

  it.each(['ata', 'Mei', 'mei'])(
    'V5: valor de lista com maiúsculas trocadas (%s) → 400',
    async (position) => {
      await refusedPlayer(meiaLua({ position }));
    },
  );

  it.each<keyof PlayerBody>([
    'name',
    'position',
    'agility',
    'age',
    'pace',
    'shooting',
    'passing',
    'dribbling',
    'defending',
    'physical',
    'potential',
  ])('V6: campo obrigatório %s ausente → 400', async (field) => {
    await refusedPlayer(without(field));
  });

  it.each<keyof PlayerBody>([
    'name',
    'position',
    'agility',
    'age',
    'potential',
  ])('V6: campo obrigatório %s nulo → 400', async (field) => {
    await refusedPlayer(meiaLua({ [field]: null }));
  });

  it('snake_case: "Agility" é outro campo, então agility fica ausente → 400', async () => {
    await refusedPlayer({ ...without('agility'), Agility: 85 });
  });

  it('snake_case: campo fora do padrão junto com o campo certo é ignorado → 201', async () => {
    const player = await acceptedPlayer(
      meiaLua({ name: 'Campo Extra', Agility: 1, loyaltyUntil: 'x' }),
    );
    expect(player.agility).toBe(85);
  });

  it('Limites: nome com 3 caracteres e duas palavras é aceito', async () => {
    const player = await acceptedPlayer(meiaLua({ name: 'A B' }));
    expect(player.name).toBe('A B');
  });

  it('Limites: nome com 100 caracteres é aceito e com 101 é recusado', async () => {
    const hundred = `Ab ${'c'.repeat(97)}`;
    expect(hundred).toHaveLength(100);
    const player = await acceptedPlayer(meiaLua({ name: hundred }));
    expect(player.name).toBe(hundred);
    await refusedPlayer(meiaLua({ name: `${hundred}d` }));
  });

  it('Limites: nome com uma só palavra → 400', async () => {
    await refusedPlayer(meiaLua({ name: 'Pelé' }));
  });

  it('Limites: nome com dígito → 400', async () => {
    await refusedPlayer(meiaLua({ name: 'Ana2 Lima' }));
  });

  it('Limites: agility 1 e 100 aceitos; 0 e 101 recusados', async () => {
    expect(
      (await acceptedPlayer(meiaLua({ name: 'Agil Um', agility: 1 }))).agility,
    ).toBe(1);
    expect(
      (await acceptedPlayer(meiaLua({ name: 'Agil Cem', agility: 100 })))
        .agility,
    ).toBe(100);
    await refusedPlayer(meiaLua({ agility: 0 }));
    await refusedPlayer(meiaLua({ agility: 101 }));
  });

  it('Limites: age 16 e 45 aceitos; 15 e 46 recusados', async () => {
    const youngest = playerWithOverall({
      name: 'Idade Mínima',
      overall: 50,
      age: 16,
    });
    expect((await acceptedPlayer(youngest)).age).toBe(16);
    const oldest = playerWithOverall({
      name: 'Idade Máxima',
      overall: 50,
      age: 45,
    });
    expect((await acceptedPlayer(oldest)).age).toBe(45);
    await refusedPlayer({ ...youngest, age: 15 });
    await refusedPlayer({ ...oldest, age: 46 });
  });

  it.each([
    'pace',
    'shooting',
    'passing',
    'dribbling',
    'defending',
    'physical',
  ] as const)(
    'Limites: %s 1 e 99 aceitos; 0 e 100 recusados',
    async (attribute) => {
      const base = playerWithOverall({
        name: 'Atributo Limite',
        overall: 50,
        potential: 99,
      });
      expect(
        (await acceptedPlayer({ ...base, [attribute]: 1 }))[attribute],
      ).toBe(1);
      expect(
        (await acceptedPlayer({ ...base, [attribute]: 99 }))[attribute],
      ).toBe(99);
      await refusedPlayer({ ...base, [attribute]: 0 });
      await refusedPlayer({ ...base, [attribute]: 100 });
    },
  );

  it('Limites: potential 1 (com todos os atributos em 1) e 99 aceitos; 0 e 100 recusados', async () => {
    const ones = playerWithOverall({
      name: 'Potencial Um',
      overall: 1,
      potential: 1,
    });
    expect((await acceptedPlayer(ones)).potential).toBe(1);
    const top = playerWithOverall({
      name: 'Potencial Máximo',
      overall: 50,
      potential: 99,
    });
    expect((await acceptedPlayer(top)).potential).toBe(99);
    await refusedPlayer({ ...ones, potential: 0 });
    await refusedPlayer({ ...top, potential: 100 });
  });

  it('Limites: soma dos seis atributos 480 aceita e 481 recusada', async () => {
    const sum480 = playerWithOverall({
      name: 'Soma Quatrocentos Oitenta',
      position: 'MEI',
      overall: 80,
    });
    expect(
      sum480.pace +
        sum480.shooting +
        sum480.passing +
        sum480.dribbling +
        sum480.defending +
        sum480.physical,
    ).toBe(480);
    const accepted = await acceptedPlayer(sum480);
    expect(accepted.overall).toBe(80);
    await refusedPlayer({ ...sum480, pace: 81, potential: 81 });
  });

  it('Limites: potential menor que o maior atributo → 400', async () => {
    await refusedPlayer(
      playerWithOverall({
        name: 'Potencial Baixo',
        overall: 70,
        potential: 69,
      }),
    );
  });

  it('Limites: com 35 anos ou mais, agility 86 → 400 e 85 aceita', async () => {
    const veteran = playerWithOverall({
      name: 'Veterano Ágil',
      overall: 50,
      age: 35,
      agility: 85,
    });
    expect((await acceptedPlayer(veteran)).agility).toBe(85);
    await refusedPlayer({ ...veteran, agility: 86 });
  });

  it('Limites: aos 33 anos ou mais, potential precisa ser igual ao maior atributo', async () => {
    const thirtyThree = playerWithOverall({
      name: 'Trinta Três',
      overall: 50,
      age: 33,
    });
    expect((await acceptedPlayer(thirtyThree)).potential).toBe(50);
    await refusedPlayer({ ...thirtyThree, potential: 51 });
    const thirtyTwo = playerWithOverall({
      name: 'Trinta Dois',
      overall: 50,
      age: 32,
      potential: 51,
    });
    expect((await acceptedPlayer(thirtyTwo)).potential).toBe(51);
  });
});

describe('B03 campos controlados ignorados, 201 com Location e consulta por id (V7, RN08)', () => {
  let playerId: number;

  it('V7 e Convenções: POST /players ignora id, base_value, market_value, overall, club_id, condition e cash e responde 201 com Location', async () => {
    const response = await api.post('/players', {
      ...MEIA_LUA,
      id: 999999,
      base_value: 1,
      market_value: 1,
      overall: 1,
      club_id: 1,
      condition: 'DOENTE',
      cash: 5,
    });
    expect(response.status).toBe(201);
    expectJsonContentType(response);
    const created = obj(response.body);
    playerId = id(created.id);
    expect(playerId).not.toBe(999999);
    expectLocation(response, `/players/${playerId}`);
    expect(created).toMatchObject({
      name: 'Meia Lua',
      position: 'MEI',
      agility: 85,
      age: 25,
      condition: 'APTO',
      base_value: 40,
      market_value: 40,
      pace: 70,
      shooting: 68,
      passing: 82,
      dribbling: 79,
      defending: 55,
      physical: 64,
      potential: 86,
      overall: 75,
      club_id: null,
    });
  });

  it('Convenções: GET /players/{id} devolve o jogador criado com os mesmos campos', async () => {
    const response = await api.get(`/players/${playerId}`);
    expect(response.status).toBe(200);
    expectJsonContentType(response);
    expect(response.body).toMatchObject({
      id: playerId,
      name: 'Meia Lua',
      position: 'MEI',
      agility: 85,
      age: 25,
      condition: 'APTO',
      base_value: 40,
      market_value: 40,
      potential: 86,
      overall: 75,
      club_id: null,
    });
  });

  it('RN08 e V7: o PUT ignora indicadores, potencial, valor base, club_id e condition', async () => {
    const response = await api.put(`/players/${playerId}`, {
      name: 'Meia Lua',
      position: 'MEI',
      agility: 85,
      age: 25,
      pace: 1,
      shooting: 1,
      passing: 1,
      dribbling: 1,
      defending: 1,
      physical: 1,
      potential: 99,
      base_value: 1,
      market_value: 1,
      overall: 1,
      club_id: 1,
      condition: 'DOENTE',
    });
    expect(response.status).toBe(200);
    expect(await getPlayer(playerId)).toMatchObject({
      pace: 70,
      shooting: 68,
      passing: 82,
      dribbling: 79,
      defending: 55,
      physical: 64,
      potential: 86,
      base_value: 40,
      market_value: 40,
      overall: 75,
      condition: 'APTO',
      club_id: null,
    });
  });

  it('RN06 e RN08: mudar posição e idade no PUT recalcula o overall e mantém o valor base', async () => {
    const response = await api.put(`/players/${playerId}`, {
      name: 'Meia Lua',
      position: 'ATA',
      agility: 60,
      age: 30,
    });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      position: 'ATA',
      agility: 60,
      age: 30,
      overall: 72,
      base_value: 40,
      market_value: 40,
    });
    expect(await getPlayer(playerId)).toMatchObject({
      position: 'ATA',
      overall: 72,
      base_value: 40,
      market_value: 40,
      potential: 86,
    });
  });
});

describe('B04 edição e alteração de condição (V1 a V6, RN08, Limites de cada campo)', () => {
  let playerId: number;
  const edit = { name: 'Davi Melo', position: 'MEI', agility: 70, age: 23 };

  beforeAll(async () => {
    playerId = await createPlayerId(
      playerWithOverall({
        name: 'Davi Melo',
        position: 'MEI',
        overall: 60,
        age: 23,
        agility: 70,
      }),
    );
  });

  const refusedEdit = (body: unknown, status = 400) =>
    expectRefusal(
      status,
      () => api.put(`/players/${playerId}`, body),
      observe.player(playerId),
    );

  const refusedCondition = (body: unknown, status = 400) =>
    expectRefusal(
      status,
      () => api.patch(`/players/${playerId}/condition`, body),
      observe.player(playerId),
    );

  it('RN08: o PUT com os quatro campos responde 200 com o jogador atualizado', async () => {
    const response = await api.put(`/players/${playerId}`, edit);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: playerId, ...edit });
  });

  it('V1: corpo do PUT que não é objeto → 400', async () => {
    await refusedEdit([]);
    await refusedEdit('x');
  });

  it.each(['name', 'position', 'agility', 'age'] as const)(
    'V6: PUT sem %s → 400, mesmo que os outros não mudem',
    async (field) => {
      await refusedEdit(omit(edit, field));
      await refusedEdit({ ...edit, [field]: null });
    },
  );

  it('V2 e V5: tipos e valores de lista errados no PUT → 400', async () => {
    await refusedEdit({ ...edit, agility: '70' });
    await refusedEdit({ ...edit, agility: 70.5 });
    await refusedEdit({ ...edit, position: 'mei' });
    await refusedEdit({ ...edit, age: 'vinte' });
  });

  it('V4 e Limites: nome com tabulação, uma palavra ou dígito no PUT → 400', async () => {
    await refusedEdit({ ...edit, name: 'Davi\tMelo' });
    await refusedEdit({ ...edit, name: 'Davi' });
    await refusedEdit({ ...edit, name: 'Davi Melo2' });
  });

  it('Limites: agility e age fora da faixa no PUT → 400', async () => {
    await refusedEdit({ ...edit, agility: 0 });
    await refusedEdit({ ...edit, agility: 101 });
    await refusedEdit({ ...edit, age: 46 });
  });

  it('V2 e V7: agility 70.0 vale 70 e campo desconhecido é ignorado no PUT', async () => {
    const raw = jsonWithLiteral({ ...edit, foo: 'bar' }, 'agility', '70.0');
    expect(raw).toContain('"agility":70.0');
    const response = await api.raw('PUT', `/players/${playerId}`, raw);
    expect(response.status).toBe(200);
    expect(obj(response.body).agility).toBe(70);
  });

  it('RN08: idade menor que a atual no PUT → 409, sem gravar', async () => {
    const aged = await api.put(`/players/${playerId}`, { ...edit, age: 30 });
    expect(aged.status).toBe(200);
    await refusedEdit({ ...edit, age: 29 }, 409);
    expect((await getPlayer(playerId)).age).toBe(30);
  });

  it('RN08: a mesma idade no PUT é aceita', async () => {
    const response = await api.put(`/players/${playerId}`, {
      ...edit,
      age: 30,
    });
    expect(response.status).toBe(200);
  });

  it.each<[string, unknown]>([
    ['sem condition', {}],
    ['condition nula', { condition: null }],
    ['condition em minúsculas', { condition: 'apto' }],
    ['condition fora da lista', { condition: 'LESIONADO' }],
    ['corpo que é array', []],
    ['corpo que é texto', 'APTO'],
  ])('V1, V5 e V6: PATCH de condição %s → 400', async (_label, body) => {
    await refusedCondition(body);
  });

  it('V7: name enviado no PATCH de condição é ignorado', async () => {
    const response = await api.patch(`/players/${playerId}/condition`, {
      condition: 'MAL_CONDICIONADO',
      name: 'Outro Nome',
    });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: playerId,
      name: 'Davi Melo',
      condition: 'MAL_CONDICIONADO',
    });
  });

  it('Limites: enviar a condição atual é aceito (200), sem mudança', async () => {
    const response = await api.patch(`/players/${playerId}/condition`, {
      condition: 'MAL_CONDICIONADO',
    });
    expect(response.status).toBe(200);
    expect(obj(response.body).condition).toBe('MAL_CONDICIONADO');
  });

  it('Limites: MAL_CONDICIONADO → DOENTE é aceito e DOENTE → APTO direto → 409', async () => {
    expect((await setCondition(playerId, 'DOENTE')).condition).toBe('DOENTE');
    await refusedCondition({ condition: 'APTO' }, 409);
    expect((await getPlayer(playerId)).condition).toBe('DOENTE');
  });

  it('Limites: DOENTE → MAL_CONDICIONADO → APTO é aceito', async () => {
    expect((await setCondition(playerId, 'MAL_CONDICIONADO')).condition).toBe(
      'MAL_CONDICIONADO',
    );
    expect((await setCondition(playerId, 'APTO')).condition).toBe('APTO');
  });

  it('Limites: APTO → DOENTE direto é aceito', async () => {
    expect((await setCondition(playerId, 'DOENTE')).condition).toBe('DOENTE');
    const response = await api.get(`/players/${playerId}`);
    expect(str(obj(response.body).condition)).toBe('DOENTE');
  });

  it('V8: PUT e PATCH em jogador inexistente → 404', async () => {
    const put = await api.put('/players/999999', edit);
    expectRefusalBody(put, 404);
    const patch = await api.patch('/players/999999/condition', {
      condition: 'APTO',
    });
    expectRefusalBody(patch, 404);
  });

  it('V1: o corpo enviado num pedido sem corpo (a exclusão) é ignorado', async () => {
    const disposable = await createPlayerId({
      ...MEIA_LUA,
      name: 'Corpo Ignorado',
    });
    const response = await api.raw('DELETE', `/players/${disposable}`, '[]');
    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    expectRefusalBody(await api.get(`/players/${disposable}`), 404);
    expect(num(obj(await getPlayer(playerId)).id)).toBe(playerId);
  });
});
