import { playerWithOverall, type PlayerBody } from '../support/factories';
import { api, expectJsonContentType } from '../support/http';
import { ids, obj, objects, str } from '../support/json';
import {
  alphabeticalKey,
  baseValue,
  compareNames,
  marketValue,
  money,
  positionRank,
  type Condition,
  type Position,
} from '../support/money';
import { expectRefusalBody } from '../support/refusal';
import {
  createPlayer,
  createPlayerId,
  editPlayerFields,
  getPlayer,
  setCondition,
} from '../support/world';

describe('B05 valor de mercado por condição, agilidade e idade (RN02 a RN05)', () => {
  interface MarketRow {
    base: number;
    overall: number;
    potential?: number;
    condition: Condition;
    agility: number;
    age: number;
    expected: number;
    note: string;
  }

  const ROW_WORDS = [
    'Um',
    'Dois',
    'Três',
    'Quatro',
    'Cinco',
    'Seis',
    'Sete',
    'Oito',
    'Nove',
    'Dez',
    'Onze',
    'Doze',
    'Treze',
  ];

  const rows: MarketRow[] = [
    {
      base: 82,
      overall: 82,
      condition: 'APTO',
      agility: 20,
      age: 25,
      expected: 82,
      note: 'a agilidade não age em APTO',
    },
    {
      base: 82,
      overall: 82,
      condition: 'APTO',
      agility: 50,
      age: 19,
      expected: 90.2,
      note: '+10% até 21 anos',
    },
    {
      base: 82,
      overall: 82,
      condition: 'MAL_CONDICIONADO',
      agility: 50,
      age: 25,
      expected: 69.7,
      note: '−15%',
    },
    {
      base: 82,
      overall: 82,
      condition: 'MAL_CONDICIONADO',
      agility: 80,
      age: 21,
      expected: 84.05,
      note: '7,5% pela metade e +10%',
    },
    {
      base: 82,
      overall: 82,
      condition: 'MAL_CONDICIONADO',
      agility: 30,
      age: 33,
      expected: 53.3,
      note: '25% e −10%',
    },
    {
      base: 82,
      overall: 82,
      condition: 'DOENTE',
      agility: 90,
      age: 25,
      expected: 69.7,
      note: '30% pela metade',
    },
    {
      base: 82,
      overall: 82,
      condition: 'DOENTE',
      agility: 30,
      age: 25,
      expected: 49.2,
      note: '−40% exatamente no teto',
    },
    {
      base: 82,
      overall: 82,
      condition: 'DOENTE',
      agility: 10,
      age: 40,
      expected: 49.2,
      note: '−50% limitado a −40%',
    },
    {
      base: 9.5,
      overall: 59,
      condition: 'MAL_CONDICIONADO',
      agility: 85,
      age: 25,
      expected: 8.79,
      note: '8,7875 arredondado',
    },
    {
      base: 1,
      overall: 40,
      condition: 'MAL_CONDICIONADO',
      agility: 50,
      age: 35,
      expected: 1,
      note: '0,75 sobe para o piso',
    },
    {
      base: 114,
      overall: 85,
      potential: 99,
      condition: 'APTO',
      agility: 60,
      age: 20,
      expected: 125.4,
      note: 'jovem promessa no valor base e +10%',
    },
    {
      base: 9.5,
      overall: 59,
      condition: 'MAL_CONDICIONADO',
      agility: 25,
      age: 22,
      expected: 7.13,
      note: '7,125 arredondado',
    },
    {
      base: 1.5,
      overall: 43,
      condition: 'DOENTE',
      agility: 50,
      age: 36,
      expected: 1,
      note: '0,90 sobe para o piso',
    },
  ];

  async function playerForRow(row: MarketRow): Promise<number> {
    const registeredAt = row.age >= 32 ? 25 : row.age;
    const playerId = await createPlayerId(
      playerWithOverall({
        name: `Mercado Linha ${ROW_WORDS[rows.indexOf(row)]}`,
        overall: row.overall,
        potential: row.potential,
        age: registeredAt,
        agility: row.age >= 32 ? 50 : row.agility,
      }),
    );
    if (row.age >= 32) {
      await editPlayerFields(playerId, { age: row.age, agility: row.agility });
    }
    if (row.condition !== 'APTO') {
      await setCondition(playerId, row.condition);
    }
    return playerId;
  }

  it.each(rows)(
    'RN05: base $base, $condition, agilidade $agility, idade $age → $expected ($note)',
    async (row) => {
      const playerId = await playerForRow(row);
      const player = await getPlayer(playerId);
      expect(player.base_value).toBe(row.base);
      expect(player.condition).toBe(row.condition);
      expect(player.agility).toBe(row.agility);
      expect(player.age).toBe(row.age);
      expect(player.market_value).toBe(row.expected);
    },
  );

  it('RN04 e RN05: o valor de mercado muda com a idade e a condição, e o valor base não', async () => {
    const playerId = await createPlayerId(
      playerWithOverall({
        name: 'Mercado Vivo',
        overall: 82,
        age: 25,
        agility: 85,
      }),
    );
    expect(await getPlayer(playerId)).toMatchObject({
      base_value: 82,
      market_value: 82,
    });
    await setCondition(playerId, 'MAL_CONDICIONADO');
    expect(await getPlayer(playerId)).toMatchObject({
      base_value: 82,
      market_value: 75.85,
    });
    await editPlayerFields(playerId, { age: 32 });
    expect(await getPlayer(playerId)).toMatchObject({
      base_value: 82,
      market_value: 67.65,
    });
    await setCondition(playerId, 'DOENTE');
    expect(await getPlayer(playerId)).toMatchObject({
      base_value: 82,
      market_value: 61.5,
    });
    await editPlayerFields(playerId, { agility: 20 });
    expect(await getPlayer(playerId)).toMatchObject({
      base_value: 82,
      market_value: 49.2,
    });
  });
});

describe('B06 indicadores, overall pelos pesos e valor base no cadastro (RN06)', () => {
  it.each<[Position, number[], number, number]>([
    ['MEI', [68, 65, 80, 78, 52, 60], 80, 73],
    ['ATA', [78, 75, 73, 82, 48, 68], 82, 76],
    ['LAT', [72, 70, 78, 76, 70, 66], 78, 72],
    ['ZAG', [50, 90, 60, 40, 80, 75], 90, 73],
    ['GOL', [55, 30, 65, 40, 72, 68], 72, 68],
  ])(
    'RN06: %s com atributos %j tem overall %i e valor base pela faixa do overall',
    async (position, values, potential, expectedOverall) => {
      const [pace, shooting, passing, dribbling, defending, physical] = values;
      const player = await createPlayer({
        name: `Overall ${position}`,
        position,
        agility: 50,
        age: 25,
        pace,
        shooting,
        passing,
        dribbling,
        defending,
        physical,
        potential,
      });
      expect(player).toMatchObject({
        pace,
        shooting,
        passing,
        dribbling,
        defending,
        physical,
        potential,
        overall: expectedOverall,
        base_value: money(baseValue(expectedOverall, potential, 25)),
      });
    },
  );

  it.each([
    [75, 86, 25, 40],
    [60, 70, 30, 10],
    [61, 70, 30, 12],
    [76, 80, 22, 46],
    [85, 92, 27, 100],
    [70, 84, 21, 34.2],
    [70, 84, 22, 30],
    [45, 90, 18, 3.63],
  ])(
    'RN06: overall %i, potencial %i e idade %i no cadastro → valor base %s',
    async (overall, potential, age, expected) => {
      const player = await createPlayer(
        playerWithOverall({ name: 'Valor Base', overall, potential, age }),
      );
      expect(player.overall).toBe(overall);
      expect(player.potential).toBe(potential);
      expect(player.base_value).toBe(expected);
      expect(player.market_value).toBe(
        money(marketValue(expected * 100, 'APTO', 50, age)),
      );
    },
  );

  it('RN06: overall 40 com potencial 66 e 36 anos → valor base 1,00 (piso)', async () => {
    const player = await createPlayer({
      name: 'Valor Piso',
      position: 'GOL',
      agility: 50,
      age: 36,
      pace: 40,
      shooting: 66,
      passing: 40,
      dribbling: 1,
      defending: 40,
      physical: 40,
      potential: 66,
    });
    expect(player.overall).toBe(40);
    expect(player.base_value).toBe(1);
    expect(player.market_value).toBe(1);
  });
});

describe('B07 listagem: busca, filtros, ordenação e paginação (RN07; Filtros e query params)', () => {
  interface Spec {
    name: string;
    position: Position;
    overall: number;
    potential?: number;
    age: number;
    agility?: number;
    condition?: Condition;
  }

  const specs: Spec[] = [
    {
      name: 'Ana Setembro',
      position: 'GOL',
      overall: 50,
      potential: 60,
      age: 20,
    },
    { name: 'Bruno Setembro', position: 'ZAG', overall: 62, age: 25 },
    {
      name: 'Caio Setembro',
      position: 'LAT',
      overall: 70,
      age: 28,
      condition: 'MAL_CONDICIONADO',
    },
    { name: 'Caio Setembro', position: 'MEI', overall: 70, age: 22 },
    { name: 'Dario Setembro', position: 'ATA', overall: 75, age: 31 },
    { name: 'Édson Setembro', position: 'GOL', overall: 41, age: 40 },
    {
      name: 'Fábio Setembro',
      position: 'ZAG',
      overall: 80,
      age: 33,
      condition: 'DOENTE',
    },
    {
      name: 'Gil Setembro',
      position: 'LAT',
      overall: 66,
      potential: 70,
      age: 18,
    },
    { name: 'Hugo Setembro', position: 'MEI', overall: 60, age: 45 },
    { name: 'Ivo Setembro', position: 'ATA', overall: 85, age: 25 },
    {
      name: 'João Setembro',
      position: 'GOL',
      overall: 76,
      age: 29,
      agility: 85,
      condition: 'MAL_CONDICIONADO',
    },
    { name: 'Kléber Setembro', position: 'ZAG', overall: 60, age: 24 },
    { name: 'Lua Setembro', position: 'LAT', overall: 73, age: 21 },
    { name: 'Mário Setembro', position: 'MEI', overall: 78, age: 26 },
    {
      name: 'Nino Setembro',
      position: 'ATA',
      overall: 45,
      potential: 90,
      age: 16,
    },
    {
      name: 'Otávio Setembro',
      position: 'GOL',
      overall: 65,
      age: 32,
      agility: 90,
      condition: 'DOENTE',
    },
    { name: 'Paulo Setembro', position: 'ZAG', overall: 99, age: 27 },
    {
      name: 'Quim Setembro',
      position: 'LAT',
      overall: 58,
      age: 35,
      condition: 'MAL_CONDICIONADO',
    },
    { name: 'Rui Setembro', position: 'MEI', overall: 69, age: 23 },
    {
      name: 'Saulo Setembro',
      position: 'ATA',
      overall: 81,
      age: 30,
      agility: 20,
      condition: 'MAL_CONDICIONADO',
    },
    { name: 'Tiago Setembro', position: 'GOL', overall: 60, age: 25 },
    {
      name: 'Ugo Setembro',
      position: 'ZAG',
      overall: 70,
      potential: 84,
      age: 19,
    },
    { name: 'Zé Setembro', position: 'ATA', overall: 74, age: 25 },
  ];

  interface Model {
    id: number;
    name: string;
    position: Position;
    age: number;
    condition: Condition;
    value: number;
  }

  const population: Model[] = [];
  const SEARCH = 'search=setembro';

  beforeAll(async () => {
    for (const spec of specs) {
      const body: PlayerBody = playerWithOverall(spec);
      const playerId = await createPlayerId(body);
      const condition = spec.condition ?? 'APTO';
      if (condition !== 'APTO') {
        await setCondition(playerId, condition);
      }
      const base = baseValue(spec.overall, body.potential, spec.age);
      population.push({
        id: playerId,
        name: spec.name,
        position: spec.position,
        age: spec.age,
        condition,
        value: marketValue(base, condition, body.agility, spec.age),
      });
    }
  });

  type SortKey =
    'name' | 'value_asc' | 'value_desc' | 'age_asc' | 'age_desc' | 'position';

  const criteria: Record<SortKey, (a: Model, b: Model) => number> = {
    name: (a, b) => compareNames(a.name, b.name),
    value_asc: (a, b) => a.value - b.value,
    value_desc: (a, b) => b.value - a.value,
    age_asc: (a, b) => a.age - b.age,
    age_desc: (a, b) => b.age - a.age,
    position: (a, b) => positionRank(a.position) - positionRank(b.position),
  };

  function sorted(models: Model[], sort: SortKey[] = ['name']): Model[] {
    return [...models].sort(
      (a, b) =>
        sort.reduce((order, key) => order || criteria[key](a, b), 0) ||
        compareNames(a.name, b.name) ||
        a.id - b.id,
    );
  }

  const byName = (models: Model[]) => sorted(models);

  async function expectListing(
    query: string,
    expected: Model[],
    meta: { page: number; limit: number },
  ): Promise<void> {
    const response = await api.get(`/players?${query}`);
    expect(response.status).toBe(200);
    const body = obj(response.body);
    expect(ids(body.data)).toEqual(expected.map((model) => model.id));
    expect(body.meta).toMatchObject({
      page: meta.page,
      limit: meta.limit,
      total_items: expected.length,
      total_pages: Math.ceil(expected.length / meta.limit),
    });
  }

  async function expectPage(
    query: string,
    expectedAll: Model[],
    page: number,
    limit: number,
  ): Promise<void> {
    const response = await api.get(`/players?${query}`);
    expect(response.status).toBe(200);
    const body = obj(response.body);
    expect(ids(body.data)).toEqual(
      expectedAll
        .slice((page - 1) * limit, page * limit)
        .map((model) => model.id),
    );
    expect(body.meta).toMatchObject({
      page,
      limit,
      total_items: expectedAll.length,
      total_pages: Math.ceil(expectedAll.length / limit),
    });
  }

  it('RN05: cada um dos 23 jogadores da carga tem o valor de mercado da regra', async () => {
    const response = await api.get(`/players?${SEARCH}&limit=50`);
    expect(response.status).toBe(200);
    const listed = objects(obj(response.body).data);
    for (const model of population) {
      const player = listed.find((item) => item.id === model.id);
      expect(player).toMatchObject({
        name: model.name,
        position: model.position,
        age: model.age,
        condition: model.condition,
        market_value: money(model.value),
        club_id: null,
      });
    }
  });

  it('RN07: a paginação padrão traz 10 por página, ordenados por nome, com total_items 23 e total_pages 3', async () => {
    await expectPage(SEARCH, byName(population), 1, 10);
  });

  it('RN07: página 3 traz do 21º ao 23º', async () => {
    await expectPage(`${SEARCH}&page=3`, byName(population), 3, 10);
  });

  it('RN07: página além da última responde 200 com data vazio e o meta correto', async () => {
    await expectPage(`${SEARCH}&page=4&limit=10`, byName(population), 4, 10);
  });

  it('RN07: limit 50 traz os 23 numa página só', async () => {
    await expectPage(`${SEARCH}&limit=50`, byName(population), 1, 50);
  });

  it('RN07: busca sem resultados responde 200 com total_items 0 e total_pages 0', async () => {
    await expectListing('search=setembroinexistente', [], {
      page: 1,
      limit: 10,
    });
  });

  it('RN07: a busca ignora maiúsculas e acentos (joao setembro encontra João Setembro, edson encontra Édson)', async () => {
    const joao = population.filter((model) => model.name === 'João Setembro');
    await expectListing(`search=${encodeURIComponent('joao setembro')}`, joao, {
      page: 1,
      limit: 10,
    });
    await expectListing(`search=${encodeURIComponent('JOÃO SETEMBRO')}`, joao, {
      page: 1,
      limit: 10,
    });
    const edson = population.filter((model) => model.name === 'Édson Setembro');
    await expectListing(
      `search=${encodeURIComponent('edson setembro')}`,
      edson,
      {
        page: 1,
        limit: 10,
      },
    );
    await expectListing(
      `search=${encodeURIComponent('ÉDSON SETEMBRO')}`,
      edson,
      {
        page: 1,
        limit: 10,
      },
    );
  });

  it('RN07: LUA, lua e Lua encontram os mesmos jogadores, todos com "lua" no nome, entre eles Lua Setembro', async () => {
    const lua = population.find((model) => model.name === 'Lua Setembro');
    const listings = await Promise.all(
      ['LUA', 'lua', 'Lua'].map((term) =>
        api.get(`/players?search=${term}&limit=50`),
      ),
    );
    for (const listing of listings) {
      expect(listing.status).toBe(200);
    }
    const bodies = listings.map((listing) => obj(listing.body));
    const found = bodies.map((body) => ids(body.data));
    expect(found[1]).toEqual(found[0]);
    expect(found[2]).toEqual(found[0]);
    expect(found[0]).toContain(obj(lua).id);
    expect(obj(bodies[0].meta).total_items).toBe(found[0].length);
    for (const player of objects(bodies[0].data)) {
      expect(alphabeticalKey(str(player.name))).toContain('lua');
    }
  });

  it('V4: espaços em volta do search são removidos', async () => {
    await expectPage(
      `search=${encodeURIComponent('  setembro  ')}`,
      byName(population),
      1,
      10,
    );
  });

  it('RN07: filtro por posição', async () => {
    const mei = byName(population.filter((model) => model.position === 'MEI'));
    await expectListing(`${SEARCH}&position=MEI`, mei, { page: 1, limit: 10 });
  });

  it('RN07: filtro por condição', async () => {
    const sick = byName(
      population.filter((model) => model.condition === 'DOENTE'),
    );
    await expectListing(`${SEARCH}&condition=DOENTE`, sick, {
      page: 1,
      limit: 10,
    });
  });

  it('RN07: free=true traz os 23, todos livres', async () => {
    await expectPage(`${SEARCH}&free=true&limit=50`, byName(population), 1, 50);
  });

  it('RN07: faixa de idade inclusiva', async () => {
    const inRange = byName(
      population.filter((model) => model.age >= 20 && model.age <= 25),
    );
    await expectListing(`${SEARCH}&min_age=20&max_age=25&limit=50`, inRange, {
      page: 1,
      limit: 50,
    });
  });

  it('RN07: faixa de valor de mercado inclusiva nas duas pontas (10,00 e 40,00)', async () => {
    const inRange = population.filter(
      (model) => model.value >= 1000 && model.value <= 4000,
    );
    expect(inRange.some((model) => model.value === 1000)).toBe(true);
    expect(inRange.some((model) => model.value === 4000)).toBe(true);
    await expectListing(
      `${SEARCH}&min_value=10&max_value=40&limit=50`,
      byName(inRange),
      { page: 1, limit: 50 },
    );
  });

  it('Filtros: vindo só um dos limites, o outro assume o extremo da faixa', async () => {
    const atLeast = byName(population.filter((model) => model.value >= 4000));
    await expectListing(`${SEARCH}&min_value=40&limit=50`, atLeast, {
      page: 1,
      limit: 50,
    });
    const atMost = byName(population.filter((model) => model.age <= 21));
    await expectListing(`${SEARCH}&max_age=21&limit=50`, atMost, {
      page: 1,
      limit: 50,
    });
    const halfCent = byName(population.filter((model) => model.value >= 50));
    await expectListing(`${SEARCH}&min_value=0.5&limit=50`, halfCent, {
      page: 1,
      limit: 50,
    });
  });

  it('RN07: filtros combinados atendem a todos ao mesmo tempo', async () => {
    const expected = byName(
      population.filter(
        (model) =>
          model.position === 'ATA' &&
          model.condition === 'APTO' &&
          model.age >= 16 &&
          model.age <= 30 &&
          model.value >= 50 &&
          model.value <= 10000,
      ),
    );
    expect(expected.length).toBeGreaterThanOrEqual(2);
    await expectListing(
      `${SEARCH}&position=ATA&condition=APTO&free=true&min_age=16&max_age=30&min_value=0.5&max_value=100`,
      expected,
      { page: 1, limit: 10 },
    );
  });

  it.each<SortKey>([
    'name',
    'value_asc',
    'value_desc',
    'age_asc',
    'age_desc',
    'position',
  ])(
    'RN07: sort=%s ordena pelo critério e desempata por nome e depois por id',
    async (sort) => {
      await expectPage(
        `${SEARCH}&sort=${sort}&limit=50`,
        sorted(population, [sort]),
        1,
        50,
      );
    },
  );

  it('RN07: o empate no nome (homônimos) é desfeito pelo id crescente', async () => {
    const homonyms = population.filter(
      (model) => model.name === 'Caio Setembro',
    );
    expect(homonyms).toHaveLength(2);
    await expectListing('search=caio%20setembro', sorted(homonyms), {
      page: 1,
      limit: 10,
    });
  });

  it('RN07: sort=position segue GOL, ZAG, LAT, MEI, ATA', async () => {
    const response = await api.get(`/players?${SEARCH}&sort=position&limit=50`);
    const positions = objects(obj(response.body).data).map(
      (player) => player.position,
    );
    expect(positions).toEqual(
      sorted(population, ['position']).map((model) => model.position),
    );
    expect([...new Set(positions)]).toEqual([
      'GOL',
      'ZAG',
      'LAT',
      'MEI',
      'ATA',
    ]);
  });

  it.each<[SortKey, SortKey]>([
    ['position', 'value_desc'],
    ['age_asc', 'value_desc'],
    ['value_asc', 'age_desc'],
  ])(
    'RN07: sort=%s,%s usa o segundo critério como desempate do primeiro',
    async (first, second) => {
      await expectPage(
        `${SEARCH}&sort=${first},${second}&limit=50`,
        sorted(population, [first, second]),
        1,
        50,
      );
    },
  );

  it('RN07: a paginação é aplicada depois de filtrar e ordenar', async () => {
    const expected = sorted(
      population.filter((model) => model.age >= 25),
      ['value_desc'],
    );
    expect(expected.length).toBeGreaterThan(5);
    await expectPage(
      `${SEARCH}&min_age=25&sort=value_desc&limit=5&page=2`,
      expected,
      2,
      5,
    );
  });

  it('Filtros: parâmetro com nome fora da tabela é ignorado', async () => {
    await expectPage(`${SEARCH}&foo=bar&ordem=nome`, byName(population), 1, 10);
  });

  it.each([
    'position=',
    'position=mei',
    'position=MEIA',
    'condition=apto',
    'condition=',
    'free=TRUE',
    'free=1',
    'free=',
    'sort=POSITION',
    'sort=value',
    'sort=',
    'sort=value_asc,value_desc',
    'sort=name,age_asc,position',
    'sort=name,',
    'sort=name,%20age_asc',
    'page=0',
    'page=01',
    'page=-1',
    'page=1.5',
    'page=abc',
    'page=',
    'limit=0',
    'limit=51',
    'limit=01',
    'limit=+5',
    'min_age=15',
    'max_age=46',
    'min_age=30&max_age=20',
    'min_age=1e1',
    'min_value=5&max_value=4',
    'min_value=-1',
    'max_value=551',
    'min_value=10.555',
    'min_value=05',
    'min_value=1e2',
    'min_value=10,5',
    'min_value=',
    'search=',
    'search=a',
    `search=${'a'.repeat(101)}`,
    'search=a%09b',
    'club_id=abc',
    'club_id=0',
    'club_id=01',
    'club_id=',
  ])(
    'Filtros: parâmetro inválido ou contraditório (%s) → 400 com message',
    async (query) => {
      const response = await api.get(`/players?${SEARCH}&${query}`);
      expectRefusalBody(response, 400);
    },
  );

  it('Filtros: club_id de clube inexistente → 404 com message', async () => {
    const response = await api.get(`/players?${SEARCH}&club_id=999999`);
    expectRefusalBody(response, 404);
    expectJsonContentType(response);
  });
});

describe('B08 exclusão lógica de jogador livre (RN09, V8)', () => {
  let playerId: number;
  const name = 'Zumbi Excluído';

  beforeAll(async () => {
    playerId = await createPlayerId(playerWithOverall({ name, overall: 50 }));
  });

  it('RN09: DELETE /players/{id} de jogador livre responde 204 sem corpo', async () => {
    const response = await api.delete(`/players/${playerId}`);
    expect(response.status).toBe(204);
    expect(response.text).toBe('');
  });

  it('RN09: GET do jogador excluído responde 404 com message', async () => {
    const response = await api.get(`/players/${playerId}`);
    expectRefusalBody(response, 404);
    expectJsonContentType(response);
  });

  it('RN09: PUT no jogador excluído responde 404', async () => {
    const response = await api.put(`/players/${playerId}`, {
      name,
      position: 'GOL',
      agility: 50,
      age: 25,
    });
    expectRefusalBody(response, 404);
  });

  it('RN09: PATCH de condição no jogador excluído responde 404', async () => {
    const response = await api.patch(`/players/${playerId}/condition`, {
      condition: 'DOENTE',
    });
    expectRefusalBody(response, 404);
  });

  it('RN09: nova exclusão do jogador excluído responde 404', async () => {
    const response = await api.delete(`/players/${playerId}`);
    expectRefusalBody(response, 404);
  });

  it('RN09: o jogador excluído não aparece em GET /players', async () => {
    const response = await api.get(
      `/players?search=${encodeURIComponent(name)}&limit=50`,
    );
    expect(response.status).toBe(200);
    expect(ids(obj(response.body).data)).not.toContain(playerId);
    expect(obj(obj(response.body).meta).total_items).toBe(0);
  });

  it('V8: DELETE de id inexistente responde 404', async () => {
    const response = await api.delete('/players/999999');
    expectRefusalBody(response, 404);
  });
});
