import { DAY, loyaltyEndFromNow, RESPONSE_STAMP } from '../support/dates';
import {
  duelist,
  playerWithOverall,
  type PlayerBody,
} from '../support/factories';
import { api, expectJsonContentType, expectLocation } from '../support/http';
import { id, ids, obj, objects, str, type JsonObject } from '../support/json';
import { CLUB_LIMIT } from '../support/money';
import { expectRefusal, expectRefusalBody, observe } from '../support/refusal';
import {
  buy,
  createPlayerId,
  deletePlayer,
  editPlayerFields,
  ensureClub,
  getClub,
  getPlayer,
  playMatch,
  sell,
  setCondition,
  setLineup,
  compareSquad,
  type ClubKey,
} from '../support/world';

async function sign(clubId: number, body: PlayerBody): Promise<number> {
  const playerId = await createPlayerId(body);
  const transaction = await buy(playerId, clubId, loyaltyEndFromNow(300 * DAY));
  expect(transaction.value).toBe(1);
  return playerId;
}

async function lineupOf(clubId: number): Promise<JsonObject> {
  const response = await api.get(`/clubs/${clubId}/lineup`);
  expect(response.status).toBe(200);
  return obj(response.body);
}

interface Starters {
  gol: number;
  zag: number;
  lat: number;
  mei: number;
  ata: number;
}

const inSquadOrder = (starters: Starters) => [
  starters.gol,
  starters.zag,
  starters.lat,
  starters.mei,
  starters.ata,
];

async function signFive(
  clubId: number,
  names: [string, string, string, string, string],
  attack: {
    gol: number;
    zag: number;
    lat: [number, number];
    mei: number;
    ata: number;
  },
): Promise<Starters> {
  const starters: Starters = {
    gol: await sign(
      clubId,
      duelist({ name: names[0], position: 'GOL', defending: attack.gol }),
    ),
    zag: await sign(
      clubId,
      duelist({ name: names[1], position: 'ZAG', defending: attack.zag }),
    ),
    lat: await sign(
      clubId,
      duelist({
        name: names[2],
        position: 'LAT',
        attack: attack.lat[0],
        defending: attack.lat[1],
      }),
    ),
    mei: await sign(
      clubId,
      duelist({
        name: names[3],
        position: 'MEI',
        attack: attack.mei,
        defending: 1,
      }),
    ),
    ata: await sign(
      clubId,
      duelist({
        name: names[4],
        position: 'ATA',
        attack: attack.ata,
        defending: 1,
      }),
    ),
  };
  const lineup = await setLineup(clubId, {
    formation: '2-1-1',
    player_ids: [
      starters.ata,
      starters.lat,
      starters.gol,
      starters.mei,
      starters.zag,
    ],
  });
  expect(ids(lineup.players)).toEqual(inSquadOrder(starters));
  expect(lineup.complete).toBe(true);
  return starters;
}

describe('B20 escalação: formações, validações, recusas sem gravar, substituição e titular que sai (RN19, V8, V9)', () => {
  let epsilon: number;
  let tubaroes: number;
  const squad: Record<
    'g1' | 'g2' | 'z1' | 'l1' | 'l2' | 'm1' | 'm2' | 'a1' | 'a2',
    number
  > = {
    g1: 0,
    g2: 0,
    z1: 0,
    l1: 0,
    l2: 0,
    m1: 0,
    m2: 0,
    a1: 0,
    a2: 0,
  };

  beforeAll(async () => {
    epsilon = await ensureClub('epsilon');
    tubaroes = await ensureClub('tubaroes');
    const plan: [keyof typeof squad, string, PlayerBody['position']][] = [
      ['g1', 'Goleiro Alfa', 'GOL'],
      ['g2', 'Goleiro Beta', 'GOL'],
      ['z1', 'Zagueiro Alfa', 'ZAG'],
      ['l1', 'Lateral Alfa', 'LAT'],
      ['l2', 'Lateral Beta', 'LAT'],
      ['m1', 'Meia Alfa', 'MEI'],
      ['m2', 'Meia Beta', 'MEI'],
      ['a1', 'Atacante Alfa', 'ATA'],
      ['a2', 'Atacante Beta', 'ATA'],
    ];
    for (const [key, name, position] of plan) {
      squad[key] = await sign(
        epsilon,
        playerWithOverall({ name, position, overall: 1 }),
      );
    }
  });

  const refusedLineup = (status: number, body: unknown) =>
    expectRefusal(
      status,
      () => api.put(`/clubs/${epsilon}/lineup`, body),
      observe.all(observe.lineup(epsilon), observe.club(epsilon)),
    );

  it('RN19: o clube nasce sem escalação: formation null, players vazio e complete false', async () => {
    expect(await lineupOf(epsilon)).toMatchObject({
      club_id: epsilon,
      formation: null,
      complete: false,
      players: [],
    });
  });

  it.each<[string, (keyof typeof squad)[]]>([
    ['3-1', ['a1', 'l2', 'g1', 'z1', 'l1']],
    ['2-2', ['a2', 'a1', 'l1', 'g1', 'z1']],
    ['2-1-1', ['m1', 'a1', 'l1', 'z1', 'g1']],
    ['1-2-1', ['a1', 'm2', 'm1', 'z1', 'g1']],
  ])(
    'RN19: formação %s aceita com 1 GOL e os jogadores de linha nos setores, em qualquer ordem no pedido',
    async (formation, keys) => {
      const playerIds = keys.map((key) => squad[key]);
      const response = await api.put(`/clubs/${epsilon}/lineup`, {
        formation,
        player_ids: playerIds,
      });
      expect(response.status).toBe(200);
      expectJsonContentType(response);
      const lineup = obj(response.body);
      expect(lineup).toMatchObject({
        club_id: epsilon,
        formation,
        complete: true,
      });
      const players = objects(lineup.players);
      expect(players).toHaveLength(5);
      expect(ids(players)).toEqual(ids([...players].sort(compareSquad)));
      expect(ids(players).sort((a, b) => a - b)).toEqual(
        [...playerIds].sort((a, b) => a - b),
      );
      for (const player of players) {
        expect(player).toMatchObject({ club_id: epsilon, condition: 'APTO' });
        for (const field of [
          'name',
          'position',
          'agility',
          'age',
          'base_value',
          'market_value',
          'overall',
          'potential',
          'defending',
        ]) {
          expect(player).toHaveProperty(field);
        }
      }
      expect(await lineupOf(epsilon)).toEqual(lineup);
    },
  );

  it('RN19: o PUT substitui a escalação inteira e não muda o caixa', async () => {
    const cashBefore = (await getClub(epsilon)).cash;
    expect(cashBefore).toBe(291);
    const lineup = await setLineup(epsilon, {
      formation: '2-2',
      player_ids: [squad.g2, squad.z1, squad.l2, squad.a2, squad.a1],
    });
    expect(ids(lineup.players)).toEqual([
      squad.g2,
      squad.z1,
      squad.l2,
      squad.a1,
      squad.a2,
    ]);
    expect(ids((await lineupOf(epsilon)).players)).toEqual([
      squad.g2,
      squad.z1,
      squad.l2,
      squad.a1,
      squad.a2,
    ]);
    expect((await getClub(epsilon)).cash).toBe(cashBefore);
  });

  it.each<[string, unknown]>([
    ['formation ausente', { player_ids: ['g1', 'z1', 'l1', 'm1', 'a1'] }],
    [
      'formation fora da lista',
      { formation: '4-0', player_ids: ['g1', 'z1', 'l1', 'm1', 'a1'] },
    ],
    [
      'formation com espaço',
      { formation: '2-1-1 ', player_ids: ['g1', 'z1', 'l1', 'm1', 'a1'] },
    ],
    [
      'formation que não é texto',
      { formation: 211, player_ids: ['g1', 'z1', 'l1', 'm1', 'a1'] },
    ],
    [
      'formation nula',
      { formation: null, player_ids: ['g1', 'z1', 'l1', 'm1', 'a1'] },
    ],
    ['player_ids ausente', { formation: '2-1-1' }],
    [
      'player_ids que não é lista',
      { formation: '2-1-1', player_ids: 'g1,z1,l1,m1,a1' },
    ],
    [
      'quatro ids',
      { formation: '2-1-1', player_ids: ['g1', 'z1', 'l1', 'm1'] },
    ],
    [
      'seis ids',
      { formation: '2-1-1', player_ids: ['g1', 'z1', 'l1', 'm1', 'a1', 'a2'] },
    ],
    [
      'ids repetidos',
      { formation: '2-1-1', player_ids: ['g1', 'z1', 'l1', 'm1', 'm1'] },
    ],
    [
      'id como texto',
      { formation: '2-1-1', player_ids: ['g1', 'z1', 'l1', 'm1', 'texto:a1'] },
    ],
    [
      'id zero',
      { formation: '2-1-1', player_ids: ['g1', 'z1', 'l1', 'm1', 0] },
    ],
    [
      'id negativo',
      { formation: '2-1-1', player_ids: ['g1', 'z1', 'l1', 'm1', -1] },
    ],
    [
      'id com fração',
      { formation: '2-1-1', player_ids: ['g1', 'z1', 'l1', 'm1', 1.5] },
    ],
    ['corpo que é array', []],
  ])(
    'RN19 e Limites: escalação com %s → 400, sem gravar',
    async (_label, template) => {
      const body = JSON.parse(
        JSON.stringify(template, (_key, value: unknown) => {
          if (typeof value === 'string' && value in squad)
            return squad[value as keyof typeof squad];
          if (typeof value === 'string' && value.startsWith('texto:'))
            return String(squad[value.slice(6) as keyof typeof squad]);
          return value;
        }),
      ) as unknown;
      await refusedLineup(400, body);
    },
  );

  it('V8: clube inexistente na URL → 404 no PUT e no GET da escalação', async () => {
    expectRefusalBody(
      await api.put('/clubs/999999/lineup', {
        formation: '2-1-1',
        player_ids: inSquadOrder({
          gol: squad.g1,
          zag: squad.z1,
          lat: squad.l1,
          mei: squad.m1,
          ata: squad.a1,
        }),
      }),
      404,
    );
    expectRefusalBody(await api.get('/clubs/999999/lineup'), 404);
    expectRefusalBody(await api.get('/clubs/abc/lineup'), 404);
  });

  it('V8: jogador inexistente ou excluído em player_ids → 404, sem gravar', async () => {
    await refusedLineup(404, {
      formation: '2-1-1',
      player_ids: [squad.g1, squad.z1, squad.l1, squad.m1, 999999],
    });
    const gone = await createPlayerId(
      playerWithOverall({
        name: 'Titular Excluído',
        overall: 1,
        position: 'ATA',
      }),
    );
    await deletePlayer(gone);
    await refusedLineup(404, {
      formation: '2-1-1',
      player_ids: [squad.g1, squad.z1, squad.l1, squad.m1, gone],
    });
  });

  it('RN19: jogador de outro clube → 409, sem gravar', async () => {
    const foreign = objects((await getClub(tubaroes)).players).find(
      (player) => player.position === 'ZAG' && player.condition === 'APTO',
    );
    await refusedLineup(409, {
      formation: '2-1-1',
      player_ids: [squad.g1, id(obj(foreign).id), squad.l1, squad.m1, squad.a1],
    });
  });

  it('RN19: jogador livre → 409, sem gravar', async () => {
    const free = await createPlayerId(
      playerWithOverall({
        name: 'Atacante Livre',
        overall: 1,
        position: 'ATA',
      }),
    );
    await refusedLineup(409, {
      formation: '2-1-1',
      player_ids: [squad.g1, squad.z1, squad.l1, squad.m1, free],
    });
  });

  it.each<[string, string, (keyof typeof squad)[]]>([
    ['dois goleiros', '3-1', ['g1', 'g2', 'z1', 'l1', 'a1']],
    ['sem goleiro', '3-1', ['z1', 'l1', 'l2', 'm1', 'a1']],
    [
      '3 na defesa e 1 no meio num 2-1-1',
      '2-1-1',
      ['g1', 'z1', 'l1', 'l2', 'm1'],
    ],
    ['meia num 3-1', '3-1', ['g1', 'z1', 'l1', 'm1', 'a1']],
    ['um atacante só num 2-2', '2-2', ['g1', 'z1', 'l1', 'l2', 'a1']],
    ['dois meias num 2-1-1', '2-1-1', ['g1', 'z1', 'm1', 'm2', 'a1']],
  ])(
    'RN19: posições que não fecham a formação (%s) → 409, sem gravar',
    async (_label, formation, keys) => {
      await refusedLineup(409, {
        formation,
        player_ids: keys.map((key) => squad[key]),
      });
    },
  );

  it('RN19: jogador DOENTE → 409, sem gravar', async () => {
    await setCondition(squad.g2, 'DOENTE');
    await refusedLineup(409, {
      formation: '2-1-1',
      player_ids: [squad.g2, squad.z1, squad.l1, squad.m1, squad.a1],
    });
  });

  it('RN19: titular vendido sai da escalação, que fica incompleta com a mesma formação', async () => {
    await setLineup(epsilon, {
      formation: '2-1-1',
      player_ids: [squad.g1, squad.z1, squad.l1, squad.m1, squad.a1],
    });
    await sell(squad.a1);
    const lineup = await lineupOf(epsilon);
    expect(lineup).toMatchObject({
      club_id: epsilon,
      formation: '2-1-1',
      complete: false,
    });
    expect(ids(lineup.players)).toEqual([
      squad.g1,
      squad.z1,
      squad.l1,
      squad.m1,
    ]);
  });

  it('RN19: titular que passa a DOENTE sai da escalação na mesma operação', async () => {
    const lineup = await setLineup(epsilon, {
      formation: '2-1-1',
      player_ids: [squad.g1, squad.z1, squad.l1, squad.m1, squad.a2],
    });
    expect(lineup.complete).toBe(true);
    await setCondition(squad.m1, 'DOENTE');
    const after = await lineupOf(epsilon);
    expect(after).toMatchObject({ formation: '2-1-1', complete: false });
    expect(ids(after.players)).toEqual([
      squad.g1,
      squad.z1,
      squad.l1,
      squad.a2,
    ]);
  });

  it('RN19: o jogador não volta sozinho à escalação quando deixa de estar DOENTE', async () => {
    await setCondition(squad.m1, 'MAL_CONDICIONADO');
    const lineup = await lineupOf(epsilon);
    expect(lineup.complete).toBe(false);
    expect(ids(lineup.players)).toEqual([
      squad.g1,
      squad.z1,
      squad.l1,
      squad.a2,
    ]);
  });
});

interface Side {
  clubId: number;
  name: string;
  starters: Starters;
}

let aguias: Side;
let delta: Side;
let gama: Side;
let firstMatchId: number;

describe('B21 partida: Location, seis duelos na ordem da regra, efeito do MAL_CONDICIONADO, result e recusas (RN20, V8, V9)', () => {
  let epsilon: number;
  let mangue: number;

  beforeAll(async () => {
    epsilon = await ensureClub('epsilon');
    mangue = await ensureClub('mangue');
    const aguiasId = await ensureClub('aguias');
    const deltaId = await ensureClub('delta');
    const gamaId = await ensureClub('gama');
    aguias = {
      clubId: aguiasId,
      name: 'Águias FC',
      starters: await signFive(
        aguiasId,
        ['Rui Prado', 'Téo Brandão', 'Davi Lins', 'Lauro Neves', 'Otto Rangel'],
        { gol: 77, zag: 84, lat: [74, 66], mei: 82, ata: 75 },
      ),
    };
    await setCondition(aguias.starters.lat, 'MAL_CONDICIONADO');
    delta = {
      clubId: deltaId,
      name: 'Delta FC',
      starters: await signFive(
        deltaId,
        ['Ivo Teles', 'Hugo Vaz', 'Lino Matos', 'Nei Soares', 'Ugo Falcão'],
        { gol: 72, zag: 84, lat: [79, 63], mei: 70, ata: 81 },
      ),
    };
    gama = {
      clubId: gamaId,
      name: 'Gama SC',
      starters: await signFive(
        gamaId,
        [
          'Igor Teles',
          'Heitor Vaz',
          'Léo Matos',
          'Neto Soares',
          'Ulisses Falcão',
        ],
        { gol: 72, zag: 84, lat: [79, 63], mei: 70, ata: 81 },
      ),
    };
  });

  const player = (
    side: Side,
    role: keyof Starters,
    name: string,
    position: string,
    condition: string,
    attribute: string,
    value: number,
  ) => ({
    player_id: side.starters[role],
    player_name: name,
    position,
    condition,
    attribute,
    value,
  });

  const readmeDuels = () => [
    {
      order: 1,
      attacking_club_id: aguias.clubId,
      attacker: player(
        aguias,
        'ata',
        'Otto Rangel',
        'ATA',
        'APTO',
        'shooting',
        75,
      ),
      defender: player(
        delta,
        'gol',
        'Ivo Teles',
        'GOL',
        'APTO',
        'defending',
        72,
      ),
      goal: true,
    },
    {
      order: 2,
      attacking_club_id: aguias.clubId,
      attacker: player(
        aguias,
        'mei',
        'Lauro Neves',
        'MEI',
        'APTO',
        'passing',
        82,
      ),
      defender: player(
        delta,
        'zag',
        'Hugo Vaz',
        'ZAG',
        'APTO',
        'defending',
        84,
      ),
      goal: false,
    },
    {
      order: 3,
      attacking_club_id: aguias.clubId,
      attacker: player(
        aguias,
        'lat',
        'Davi Lins',
        'LAT',
        'MAL_CONDICIONADO',
        'dribbling',
        63,
      ),
      defender: player(
        delta,
        'lat',
        'Lino Matos',
        'LAT',
        'APTO',
        'defending',
        63,
      ),
      goal: false,
    },
    {
      order: 4,
      attacking_club_id: delta.clubId,
      attacker: player(
        delta,
        'ata',
        'Ugo Falcão',
        'ATA',
        'APTO',
        'shooting',
        81,
      ),
      defender: player(
        aguias,
        'gol',
        'Rui Prado',
        'GOL',
        'APTO',
        'defending',
        77,
      ),
      goal: true,
    },
    {
      order: 5,
      attacking_club_id: delta.clubId,
      attacker: player(
        delta,
        'mei',
        'Nei Soares',
        'MEI',
        'APTO',
        'passing',
        70,
      ),
      defender: player(
        aguias,
        'zag',
        'Téo Brandão',
        'ZAG',
        'APTO',
        'defending',
        84,
      ),
      goal: false,
    },
    {
      order: 6,
      attacking_club_id: delta.clubId,
      attacker: player(
        delta,
        'lat',
        'Lino Matos',
        'LAT',
        'APTO',
        'dribbling',
        79,
      ),
      defender: player(
        aguias,
        'lat',
        'Davi Lins',
        'LAT',
        'MAL_CONDICIONADO',
        'defending',
        56,
      ),
      goal: true,
    },
  ];

  const snapshot = async () => ({
    clubs: await Promise.all(
      [aguias, delta].map((side) => getClub(side.clubId)),
    ),
    lineups: await Promise.all(
      [aguias, delta].map((side) => lineupOf(side.clubId)),
    ),
    players: await Promise.all(
      [...inSquadOrder(aguias.starters), ...inSquadOrder(delta.starters)].map(
        (playerId) => getPlayer(playerId),
      ),
    ),
  });

  it('RN20: Águias FC 1 × 2 Delta FC, o exemplo do enunciado, com 201, Location e os seis duelos exatos', async () => {
    const before = await snapshot();
    const response = await api.post('/matches', {
      home_club_id: aguias.clubId,
      away_club_id: delta.clubId,
    });
    expect(response.status).toBe(201);
    expectJsonContentType(response);
    const match = obj(response.body);
    firstMatchId = id(match.id);
    expectLocation(response, `/matches/${firstMatchId}`);
    expect(str(match.played_at)).toMatch(RESPONSE_STAMP);
    expect(match).toMatchObject({
      home: {
        club_id: aguias.clubId,
        club_name: 'Águias FC',
        formation: '2-1-1',
        goals: 1,
      },
      away: {
        club_id: delta.clubId,
        club_name: 'Delta FC',
        formation: '2-1-1',
        goals: 2,
      },
      result: 'VISITANTE',
    });
    const duels = objects(match.duels);
    expect(duels).toHaveLength(6);
    expect(duels).toMatchObject(readmeDuels());
    expect(await snapshot()).toEqual(before);
  });

  it('RN20: Delta FC 2 × 1 Águias FC com os lados trocados dá MANDANTE', async () => {
    const match = await playMatch(delta.clubId, aguias.clubId);
    expect(match).toMatchObject({
      home: { club_id: delta.clubId, goals: 2 },
      away: { club_id: aguias.clubId, goals: 1 },
      result: 'MANDANTE',
    });
    const duels = objects(match.duels);
    expect(duels.map((duel) => duel.goal)).toEqual([
      true,
      false,
      true,
      true,
      false,
      false,
    ]);
    expect(duels.map((duel) => duel.attacking_club_id)).toEqual([
      delta.clubId,
      delta.clubId,
      delta.clubId,
      aguias.clubId,
      aguias.clubId,
      aguias.clubId,
    ]);
  });

  it('RN20: Delta FC 2 × 2 Gama SC, com escalações espelhadas, dá EMPATE', async () => {
    const match = await playMatch(delta.clubId, gama.clubId);
    expect(match).toMatchObject({
      home: { club_id: delta.clubId, club_name: 'Delta FC', goals: 2 },
      away: { club_id: gama.clubId, club_name: 'Gama SC', goals: 2 },
      result: 'EMPATE',
    });
    expect(objects(match.duels).map((duel) => duel.goal)).toEqual([
      true,
      false,
      true,
      true,
      false,
      true,
    ]);
  });

  it('RN20: a partida não muda o caixa, a escalação nem os jogadores', async () => {
    const before = await snapshot();
    await playMatch(aguias.clubId, delta.clubId);
    expect(await snapshot()).toEqual(before);
    expect((await getClub(aguias.clubId)).cash).toBe(295);
  });

  it('RN20 e V9: mandante igual ao visitante → 400, sem gravar', async () => {
    await expectRefusal(
      400,
      () =>
        api.post('/matches', {
          home_club_id: aguias.clubId,
          away_club_id: aguias.clubId,
        }),
      observe.matches(),
    );
  });

  it.each<[string, unknown]>([
    ['home_club_id ausente', { away_club_id: 'delta' }],
    ['away_club_id nulo', { home_club_id: 'aguias', away_club_id: null }],
    [
      'home_club_id como texto',
      { home_club_id: 'texto:aguias', away_club_id: 'delta' },
    ],
    ['away_club_id zero', { home_club_id: 'aguias', away_club_id: 0 }],
    ['away_club_id negativo', { home_club_id: 'aguias', away_club_id: -1 }],
    ['corpo que é array', []],
  ])(
    'Limites e V1 a V6: partida com %s → 400, sem gravar',
    async (_label, template) => {
      const clubs: Record<string, number> = {
        aguias: aguias.clubId,
        delta: delta.clubId,
      };
      const body = JSON.parse(
        JSON.stringify(template, (_key, value: unknown) => {
          if (typeof value === 'string' && value in clubs) return clubs[value];
          if (typeof value === 'string' && value.startsWith('texto:'))
            return String(clubs[value.slice(6)]);
          return value;
        }),
      ) as unknown;
      await expectRefusal(
        400,
        () => api.post('/matches', body),
        observe.matches(),
      );
    },
  );

  it('V8: clube inexistente → 404, sem gravar', async () => {
    await expectRefusal(
      404,
      () =>
        api.post('/matches', {
          home_club_id: 999999,
          away_club_id: delta.clubId,
        }),
      observe.matches(),
    );
    await expectRefusal(
      404,
      () =>
        api.post('/matches', {
          home_club_id: aguias.clubId,
          away_club_id: 999999,
        }),
      observe.matches(),
    );
  });

  it('RN20: clube sem escalação completa (nunca escalou, ou perdeu um titular) → 409, sem gravar', async () => {
    await expectRefusal(
      409,
      () =>
        api.post('/matches', {
          home_club_id: mangue,
          away_club_id: delta.clubId,
        }),
      observe.matches(),
    );
    await expectRefusal(
      409,
      () =>
        api.post('/matches', {
          home_club_id: delta.clubId,
          away_club_id: epsilon,
        }),
      observe.matches(),
    );
  });

  it('RN20: os duelos guardam nome, posição, condição e valores do momento, mesmo depois de editar o jogador', async () => {
    await editPlayerFields(aguias.starters.ata, {
      name: 'Otto Rangel Filho',
      agility: 10,
    });
    const match = obj((await api.get(`/matches/${firstMatchId}`)).body);
    expect(objects(match.duels)).toMatchObject(readmeDuels());
    expect((await getPlayer(aguias.starters.ata)).name).toBe(
      'Otto Rangel Filho',
    );
  });
});

describe('B22 histórico de partidas e classificação (RN21; Filtros e query params)', () => {
  let corujas: Side;
  let falcoes: Side;
  let leoes: Side;
  let clubNames: Record<number, string>;

  beforeAll(async () => {
    const corujasId = await ensureClub('corujas');
    const falcoesId = await ensureClub('falcoes');
    const leoesId = await ensureClub('leoes');
    const design = {
      gol: 70,
      zag: 80,
      lat: [60, 70] as [number, number],
      mei: 60,
      ata: 80,
    };
    corujas = {
      clubId: corujasId,
      name: 'Corujas do Cabo',
      starters: await signFive(
        corujasId,
        [
          'Coruja Goleiro',
          'Coruja Zagueiro',
          'Coruja Lateral',
          'Coruja Meia',
          'Coruja Atacante',
        ],
        design,
      ),
    };
    falcoes = {
      clubId: falcoesId,
      name: 'Falcões do Agreste',
      starters: await signFive(
        falcoesId,
        [
          'Falcão Goleiro',
          'Falcão Zagueiro',
          'Falcão Lateral',
          'Falcão Meia',
          'Falcão Atacante',
        ],
        design,
      ),
    };
    leoes = {
      clubId: leoesId,
      name: 'Leões da Serra',
      starters: await signFive(
        leoesId,
        [
          'Leão Goleiro',
          'Leão Zagueiro',
          'Leão Lateral',
          'Leão Meia',
          'Leão Atacante',
        ],
        {
          gol: 60,
          zag: 80,
          lat: [50, 70],
          mei: 50,
          ata: 50,
        },
      ),
    };
    clubNames = Object.fromEntries(
      objects((await api.get('/clubs')).body).map((club) => [
        id(club.id),
        str(club.name),
      ]),
    );
  });

  it('RN20: Corujas do Cabo 1 × 1 Falcões do Agreste e Leões da Serra 0 × 1 Corujas do Cabo', async () => {
    const draw = await playMatch(corujas.clubId, falcoes.clubId);
    expect(draw).toMatchObject({
      home: { goals: 1 },
      away: { goals: 1 },
      result: 'EMPATE',
    });
    const loss = await playMatch(leoes.clubId, corujas.clubId);
    expect(loss).toMatchObject({
      home: { goals: 0 },
      away: { goals: 1 },
      result: 'VISITANTE',
    });
  });

  it('RN21: GET /matches lista da mais recente para a mais antiga, com placar e result', async () => {
    const response = await api.get('/matches');
    expect(response.status).toBe(200);
    const matches = objects(response.body);
    expect(matches).toHaveLength(6);
    expect(ids(matches)).toEqual([...ids(matches)].sort((a, b) => b - a));
    expect(
      matches.map((match) => [
        obj(match.home).club_id,
        obj(match.away).club_id,
        match.result,
      ]),
    ).toEqual([
      [leoes.clubId, corujas.clubId, 'VISITANTE'],
      [corujas.clubId, falcoes.clubId, 'EMPATE'],
      [aguias.clubId, delta.clubId, 'VISITANTE'],
      [delta.clubId, gama.clubId, 'EMPATE'],
      [delta.clubId, aguias.clubId, 'MANDANTE'],
      [aguias.clubId, delta.clubId, 'VISITANTE'],
    ]);
    for (const match of matches) {
      expect(str(match.played_at)).toMatch(RESPONSE_STAMP);
      expect(match).toMatchObject({
        home: {
          club_name: clubNames[id(obj(match.home).club_id)],
          formation: '2-1-1',
        },
        away: {
          club_name: clubNames[id(obj(match.away).club_id)],
          formation: '2-1-1',
        },
      });
    }
  });

  it('RN21: club_id filtra as partidas em que o clube foi mandante ou visitante', async () => {
    const response = await api.get(`/matches?club_id=${aguias.clubId}`);
    expect(response.status).toBe(200);
    const matches = objects(response.body);
    expect(matches).toHaveLength(3);
    for (const match of matches) {
      expect([obj(match.home).club_id, obj(match.away).club_id]).toContain(
        aguias.clubId,
      );
    }
    expect(ids(matches)).toEqual([...ids(matches)].sort((a, b) => b - a));
    const none = await api.get(`/matches?club_id=${await ensureClub('zebra')}`);
    expect(none.status).toBe(200);
    expect(none.body).toEqual([]);
  });

  it.each([
    'club_id=abc',
    'club_id=0',
    'club_id=01',
    'club_id=',
    'club_id=-1',
    'club_id=1.5',
  ])('Filtros: GET /matches?%s → 400 com message', async (query) => {
    expectRefusalBody(await api.get(`/matches?${query}`), 400);
  });

  it('Filtros: club_id de clube inexistente → 404 com message', async () => {
    expectRefusalBody(await api.get('/matches?club_id=999999'), 404);
  });

  it('RN21: GET /matches/{id} devolve a partida com os seis duelos numerados de 1 a 6', async () => {
    const response = await api.get(`/matches/${firstMatchId}`);
    expect(response.status).toBe(200);
    const match = obj(response.body);
    expect(match).toMatchObject({
      id: firstMatchId,
      home: { club_id: aguias.clubId, goals: 1 },
      away: { club_id: delta.clubId, goals: 2 },
      result: 'VISITANTE',
    });
    const duels = objects(match.duels);
    expect(duels.map((duel) => duel.order)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(duels.map((duel) => duel.goal)).toEqual([
      true,
      false,
      false,
      true,
      false,
      true,
    ]);
  });

  it('RN21: GET /standings traz todos os clubes ordenados por pontos, saldo, gols marcados e nome, com position de 1 a 20', async () => {
    const response = await api.get('/standings');
    expect(response.status).toBe(200);
    const rows = objects(response.body);
    expect(rows).toHaveLength(CLUB_LIMIT);
    expect(rows.map((row) => row.position)).toEqual(
      rows.map((_row, index) => index + 1),
    );
    const zeroRow = (name: string) => ({
      club_name: name,
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goals_for: 0,
      goals_against: 0,
      goal_difference: 0,
      points: 0,
    });
    const zeroKeys: ClubKey[] = [
      'aguiasSemAcento',
      'anaLima',
      'anaHifenLima',
      'bravos',
      'epsilon',
      'gavioes',
      'mangue',
      'onda',
      'saoPaulo',
      'tubaroes',
      'urubus',
      'vilaNova',
      'xavante',
      'zebra',
    ];
    const zeroNames = await Promise.all(
      zeroKeys.map(async (key) => clubNames[await ensureClub(key)]),
    );
    expect(rows).toMatchObject([
      {
        position: 1,
        club_id: delta.clubId,
        club_name: 'Delta FC',
        played: 4,
        wins: 3,
        draws: 1,
        losses: 0,
        goals_for: 8,
        goals_against: 5,
        goal_difference: 3,
        points: 10,
      },
      {
        position: 2,
        club_id: corujas.clubId,
        club_name: 'Corujas do Cabo',
        played: 2,
        wins: 1,
        draws: 1,
        losses: 0,
        goals_for: 2,
        goals_against: 1,
        goal_difference: 1,
        points: 4,
      },
      {
        position: 3,
        club_id: gama.clubId,
        club_name: 'Gama SC',
        played: 1,
        wins: 0,
        draws: 1,
        losses: 0,
        goals_for: 2,
        goals_against: 2,
        goal_difference: 0,
        points: 1,
      },
      {
        position: 4,
        club_id: falcoes.clubId,
        club_name: 'Falcões do Agreste',
        played: 1,
        wins: 0,
        draws: 1,
        losses: 0,
        goals_for: 1,
        goals_against: 1,
        goal_difference: 0,
        points: 1,
      },
      ...zeroNames.map(zeroRow),
      {
        position: 19,
        club_id: leoes.clubId,
        club_name: 'Leões da Serra',
        played: 1,
        wins: 0,
        draws: 0,
        losses: 1,
        goals_for: 0,
        goals_against: 1,
        goal_difference: -1,
        points: 0,
      },
      {
        position: 20,
        club_id: aguias.clubId,
        club_name: 'Águias FC',
        played: 3,
        wins: 0,
        draws: 0,
        losses: 3,
        goals_for: 3,
        goals_against: 6,
        goal_difference: -3,
        points: 0,
      },
    ]);
  });
});
