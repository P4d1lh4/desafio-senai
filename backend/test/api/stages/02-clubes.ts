import { CLUB_NAME_60 } from '../support/factories';
import { api, expectJsonContentType, expectLocation } from '../support/http';
import { id, obj, objects } from '../support/json';
import { CLUB_LIMIT, INITIAL_CASH, money } from '../support/money';
import { expectRefusal, observe } from '../support/refusal';
import { CLUBS, ensureClub, type ClubKey } from '../support/world';

describe('B09 clubes: criação, nome único, sigla, limite de 20 e ordem por nome (RN10, RN11, Limites de cada campo)', () => {
  const clubIds: Partial<Record<ClubKey, number>> = {};

  const refusedClub = (body: unknown, status = 400) =>
    expectRefusal(status, () => api.post('/clubs', body), observe.clubs());

  async function create(key: ClubKey) {
    const plan = CLUBS[key];
    const response = await api.post('/clubs', {
      name: 'sent' in plan ? plan.sent : plan.name,
      acronym: plan.acronym,
    });
    expect(response.status).toBe(201);
    const club = obj(response.body);
    clubIds[key] = id(club.id);
    expect(club).toMatchObject({
      name: plan.name,
      acronym: plan.acronym,
      cash: money(INITIAL_CASH),
      squad_value: 0,
      net_worth: money(INITIAL_CASH),
    });
    return { response, club };
  }

  it('RN10 e Convenções: POST /clubs responde 201 com Location, caixa 300,00, squad_value 0,00 e net_worth 300,00', async () => {
    const { response, club } = await create('aguias');
    expectJsonContentType(response);
    expectLocation(response, `/clubs/${id(club.id)}`);
    const fetched = await api.get(`/clubs/${id(club.id)}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body).toMatchObject({
      id: club.id,
      name: 'Águias FC',
      acronym: 'AGU',
      cash: 300,
      squad_value: 0,
      net_worth: 300,
      players: [],
    });
  });

  it('RN10: "  águias   fc " repete "Águias FC" depois da V4, ignorando maiúsculas → 409, sem gravar', async () => {
    await refusedClub({ name: '  águias   fc ', acronym: 'AGF' }, 409);
  });

  it('RN10: "Aguias FC" (sem acento) é outro nome e é aceito', async () => {
    await create('aguiasSemAcento');
  });

  it('RN10: sigla já cadastrada → 409, sem gravar', async () => {
    await refusedClub({ name: 'Agulhas FC', acronym: 'AGU' }, 409);
  });

  it('V4: espaços em volta e repetidos no nome do clube são normalizados antes de gravar', async () => {
    const { club } = await create('vilaNova');
    expect(club.name).toBe('Vila Nova EC');
    expect(obj((await api.get(`/clubs/${id(club.id)}`)).body).name).toBe(
      'Vila Nova EC',
    );
  });

  it('Limites: nome com 60 caracteres é aceito e com 61 é recusado', async () => {
    expect(CLUB_NAME_60).toHaveLength(60);
    const { club } = await create('bravos');
    expect(club.name).toBe(CLUB_NAME_60);
    await refusedClub({ name: `${CLUB_NAME_60}C`, acronym: 'BDN' });
  });

  it('Limites: letras com acento, hífen e ponto são aceitos no nome', async () => {
    const { club } = await create('saoPaulo');
    expect(club.name).toBe('São-Paulo F.C.');
  });

  it.each<[string, unknown]>([
    ['uma só palavra', { name: 'Flamengo', acronym: 'FLA' }],
    [
      'seis palavras',
      { name: 'Clube de Regatas do Rio Grande', acronym: 'CDR' },
    ],
    ['dígito', { name: 'Bravos2 do Norte', acronym: 'BDN' }],
    ['caractere & fora da lista', { name: 'Bravos & Norte', acronym: 'BNO' }],
    ['sublinhado', { name: 'Bravos_do Norte', acronym: 'BDN' }],
    ['vírgula', { name: 'Bravos, Norte', acronym: 'BNO' }],
    ['tabulação', { name: 'Bravos\tdo Norte', acronym: 'BDN' }],
    ['nome vazio depois da V4', { name: '   ', acronym: 'BDN' }],
    ['nome ausente', { acronym: 'BDN' }],
    ['nome nulo', { name: null, acronym: 'BDN' }],
    ['nome que não é texto', { name: 123, acronym: 'BDN' }],
    ['sigla ausente', { name: 'Clube Hipotético' }],
    ['corpo que é array', []],
  ])(
    'Limites e V1 a V6: nome do clube com %s → 400, sem gravar',
    async (_label, body) => {
      await refusedClub(body);
    },
  );

  it.each<[string, string, string]>([
    ['minúsculas', 'Clube Hipotético', 'chi'],
    ['duas letras', 'Clube Hipotético', 'CH'],
    ['quatro letras', 'Clube Hipotético', 'CHIP'],
    ['dígito', 'Clube Hipotético', 'CH1'],
    ['letra com acento', 'Clube Hipotético', 'CHÉ'],
    ['primeira letra diferente da primeira do nome', 'Clube Hipotético', 'HIP'],
    ['letras fora da ordem do nome', 'Clube Hipotético', 'CIH'],
    ['letra que não aparece no nome', 'Clube Hipotético', 'CXZ'],
    ['três letras iguais', 'Ana Alves Amaral', 'AAA'],
    ['espaço dentro', 'Clube Hipotético', ' CH'],
  ])(
    'Limites: sigla com %s → 400, sem gravar',
    async (_label, name, acronym) => {
      await refusedClub({ name, acronym });
    },
  );

  it('Limites: sigla que não é texto → 400', async () => {
    await refusedClub({ name: 'Clube Hipotético', acronym: 123 });
  });

  it.each<ClubKey>([
    'zebra',
    'mangue',
    'delta',
    'tubaroes',
    'xavante',
    'epsilon',
    'anaHifenLima',
    'gama',
    'corujas',
    'urubus',
    'anaLima',
    'falcoes',
    'onda',
    'leoes',
    'gavioes',
  ])('RN10: cria o clube %s com caixa 300,00', async (key) => {
    await create(key);
  });

  it('RN10: a liga aceita 20 clubes e o 21º é recusado com 409, sem gravar', async () => {
    const listing = await api.get('/clubs');
    expect(objects(listing.body)).toHaveLength(CLUB_LIMIT);
    await refusedClub({ name: 'Yara Esporte Clube', acronym: 'YEC' }, 409);
  });

  it('RN11 e Premissas: GET /clubs ordena pelo nome sem acentos, com espaço antes do hífen e empate pelo id', async () => {
    const response = await api.get('/clubs');
    expect(response.status).toBe(200);
    const clubs = objects(response.body);
    expect(clubs.map((club) => club.name)).toEqual([
      'Águias FC',
      'Aguias FC',
      'Ana Lima EC',
      'Ana-Lima EC',
      CLUB_NAME_60,
      'Corujas do Cabo',
      'Delta FC',
      'Épsilon EC',
      'Falcões do Agreste',
      'Gama SC',
      'Gaviões do Sertão',
      'Leões da Serra',
      'Mangue FC',
      'Onda Verde FC',
      'São-Paulo F.C.',
      'Tubarões EC',
      'Urubus da Mata',
      'Vila Nova EC',
      'Xavante Clube',
      'Zebra Azul FC',
    ]);
    expect(id(clubs[0].id)).toBeLessThan(id(clubs[1].id));
    const listedIds = clubs.map((club) => id(club.id));
    expect(listedIds).not.toEqual([...listedIds].sort((a, b) => a - b));
  });

  it('RN11: sort=name devolve a mesma ordem e cada clube traz id, name, acronym, cash, squad_value e net_worth', async () => {
    const response = await api.get('/clubs?sort=name');
    expect(response.status).toBe(200);
    const clubs = objects(response.body);
    expect(clubs.map((club) => club.id)).toEqual(
      objects((await api.get('/clubs')).body).map((club) => club.id),
    );
    for (const club of clubs) {
      expect(typeof club.id).toBe('number');
      expect(typeof club.name).toBe('string');
      expect(typeof club.acronym).toBe('string');
      expect(club).toMatchObject({ cash: 300, squad_value: 0, net_worth: 300 });
    }
  });

  it('ensureClub encontra os clubes criados pelo nome, sem criar de novo', async () => {
    for (const key of Object.keys(CLUBS) as ClubKey[]) {
      expect(await ensureClub(key)).toBe(clubIds[key]);
    }
    expect(objects((await api.get('/clubs')).body)).toHaveLength(CLUB_LIMIT);
  });
});
