import { api } from '../support/http';
import { id, ids, num, obj, objects, str } from '../support/json';
import { cents, compareNames, type Position } from '../support/money';
import { expectRefusal, expectRefusalBody, observe } from '../support/refusal';
import { ensureClub, getClub, getPlayer } from '../support/world';

describe('B17 clubes por patrimônio, filtros club_id e free=false, e 409 em jogador com clube (RN07, RN09, RN11)', () => {
  let tubaroes: number;

  beforeAll(async () => {
    tubaroes = await ensureClub('tubaroes');
  });

  type ClubRow = { id: number; name: string; netWorth: number };

  async function listedClubs(): Promise<ClubRow[]> {
    const response = await api.get('/clubs');
    expect(response.status).toBe(200);
    return objects(response.body).map((club) => ({
      id: id(club.id),
      name: str(club.name),
      netWorth: cents(num(club.net_worth)),
    }));
  }

  const byNetWorth =
    (direction: 1 | -1) =>
    (a: ClubRow, b: ClubRow): number =>
      direction * (b.netWorth - a.netWorth) ||
      compareNames(a.name, b.name) ||
      a.id - b.id;

  it('RN11: net_worth é caixa mais valor do elenco em cada clube', async () => {
    const clubs = objects((await api.get('/clubs')).body);
    expect(clubs).toHaveLength(20);
    for (const club of clubs) {
      expect(cents(num(club.net_worth))).toBe(
        cents(num(club.cash)) + cents(num(club.squad_value)),
      );
    }
  });

  it('RN11: sort=net_worth_desc ordena do maior patrimônio para o menor, com empate por nome e depois por id', async () => {
    const clubs = await listedClubs();
    const top = [...clubs].sort(byNetWorth(1));
    expect(
      top.filter((club) => club.netWorth === top[0].netWorth).length,
    ).toBeGreaterThan(1);
    expect(new Set(clubs.map((club) => club.netWorth)).size).toBeGreaterThan(2);
    const response = await api.get('/clubs?sort=net_worth_desc');
    expect(response.status).toBe(200);
    expect(ids(response.body)).toEqual(top.map((club) => club.id));
  });

  it('RN11: sort=net_worth_asc ordena do menor patrimônio para o maior, com o mesmo desempate', async () => {
    const clubs = await listedClubs();
    const response = await api.get('/clubs?sort=net_worth_asc');
    expect(response.status).toBe(200);
    expect(ids(response.body)).toEqual(
      [...clubs].sort(byNetWorth(-1)).map((club) => club.id),
    );
  });

  it.each([
    'sort=',
    'sort=NET_WORTH_DESC',
    'sort=name,net_worth_desc',
    'sort=value_desc',
    'sort=net_worth',
  ])('Filtros: GET /clubs?%s → 400 com message', async (query) => {
    expectRefusalBody(await api.get(`/clubs?${query}`), 400);
  });

  it('RN07: GET /players?club_id traz só o elenco do clube', async () => {
    const squad = ids((await getClub(tubaroes)).players).sort((a, b) => a - b);
    const response = await api.get(`/players?club_id=${tubaroes}&limit=50`);
    expect(response.status).toBe(200);
    const body = obj(response.body);
    expect(ids(body.data).sort((a, b) => a - b)).toEqual(squad);
    expect(obj(body.meta).total_items).toBe(squad.length);
    for (const player of objects(body.data)) {
      expect(player.club_id).toBe(tubaroes);
    }
  });

  it('RN07: free=false traz exatamente os jogadores que têm clube', async () => {
    const clubs = objects((await api.get('/clubs')).body);
    const withClub: number[] = [];
    for (const club of clubs) {
      withClub.push(...ids((await getClub(id(club.id))).players));
    }
    withClub.sort((a, b) => a - b);
    const response = await api.get('/players?free=false&limit=50');
    expect(response.status).toBe(200);
    const body = obj(response.body);
    expect(obj(body.meta).total_items).toBe(withClub.length);
    expect(ids(body.data).sort((a, b) => a - b)).toEqual(withClub);
  });

  it('Filtros: free=false junto com club_id é aceito', async () => {
    const squad = ids((await getClub(tubaroes)).players).sort((a, b) => a - b);
    const response = await api.get(
      `/players?free=false&club_id=${tubaroes}&limit=50`,
    );
    expect(response.status).toBe(200);
    expect(ids(obj(response.body).data).sort((a, b) => a - b)).toEqual(squad);
  });

  it('RN09: excluir jogador que está num clube → 409, sem gravar', async () => {
    const playerId = ids((await getClub(tubaroes)).players)[0];
    await expectRefusal(
      409,
      () => api.delete(`/players/${playerId}`),
      observe.all(observe.player(playerId), observe.club(tubaroes)),
    );
  });

  it('RN08: mudar a posição de jogador com clube no PUT → 409, sem gravar', async () => {
    const player = objects((await getClub(tubaroes)).players)[0];
    const playerId = id(player.id);
    const otherPosition: Position =
      str(player.position) === 'ATA' ? 'MEI' : 'ATA';
    await expectRefusal(
      409,
      () =>
        api.put(`/players/${playerId}`, {
          name: str(player.name),
          position: otherPosition,
          agility: num(player.agility),
          age: num(player.age),
        }),
      observe.all(observe.player(playerId), observe.club(tubaroes)),
    );
  });

  it('RN08: o PUT de jogador com clube que mantém a posição é aceito', async () => {
    const player = objects((await getClub(tubaroes)).players)[0];
    const playerId = id(player.id);
    const response = await api.put(`/players/${playerId}`, {
      name: `${str(player.name)} Filho`,
      position: str(player.position),
      agility: num(player.agility),
      age: num(player.age),
    });
    expect(response.status).toBe(200);
    expect((await getPlayer(playerId)).name).toBe(`${str(player.name)} Filho`);
  });
});

describe('B07 (com clubes) combinação contraditória free=true com club_id (Filtros e query params)', () => {
  it('Filtros: free=true junto com club_id existente → 400 com message', async () => {
    const tubaroes = await ensureClub('tubaroes');
    expectRefusalBody(
      await api.get(`/players?free=true&club_id=${tubaroes}`),
      400,
    );
  });
});
