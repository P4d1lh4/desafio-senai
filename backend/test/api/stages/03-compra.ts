import {
  DAY,
  HOUR,
  MINUTE,
  ceilMinute,
  floorMinute,
  loyaltyEndAt,
  loyaltyEndFromNow,
  parseResponseStamp,
  remainingDays,
  requestStamp,
  RESPONSE_STAMP,
  type LoyaltyEnd,
} from '../support/dates';
import { MEIA_LUA, playerWithOverall } from '../support/factories';
import { api } from '../support/http';
import { id, num, obj, objects, str } from '../support/json';
import {
  cents,
  MAX_LOYALTY_DAYS,
  money,
  penaltyRate,
  purchaseFee,
  SQUAD_LIMIT,
  type Condition,
} from '../support/money';
import { expectRefusal, observe } from '../support/refusal';
import {
  buy,
  createPlayerId,
  deletePlayer,
  editPlayerFields,
  ensureClub,
  getClub,
  getPlayer,
  setCondition,
} from '../support/world';

interface Purchase {
  playerId: number;
  clubId: number;
  valueCents: number;
  cashBeforeCents: number;
  loyalty: LoyaltyEnd;
  playerName: string;
}

async function expectPurchase(purchase: Purchase) {
  const { playerId, clubId, valueCents, cashBeforeCents, loyalty } = purchase;
  const feeCents = purchaseFee(valueCents);
  const sentAt = Date.now();
  const response = await api.post(`/players/${playerId}/buy`, {
    club_id: clubId,
    loyalty_until: loyalty.sent,
  });
  expect(response.status).toBe(200);
  const transaction = obj(response.body);
  expect(transaction).toMatchObject({
    club_id: clubId,
    player_id: playerId,
    player_name: purchase.playerName,
    type: 'COMPRA',
    value: money(valueCents),
    fee: money(feeCents),
    penalty: 0,
    profit: null,
    cash_change: money(-(valueCents + feeCents)),
    contract: {
      purchase_value: money(valueCents),
      loyalty_until: loyalty.expected,
      status: 'ATIVO',
    },
    club_cash: money(cashBeforeCents - valueCents - feeCents),
  });
  expect(str(transaction.created_at)).toMatch(RESPONSE_STAMP);
  expect(
    Math.abs(parseResponseStamp(str(transaction.created_at)) - sentAt),
  ).toBeLessThan(10 * MINUTE);
  return transaction;
}

function cheap(name: string) {
  return playerWithOverall({ name, overall: 1 });
}

describe('B10 compra: preço pelo valor de mercado, taxa, limite de 50% do caixa, contrato e elenco (RN12, RN13)', () => {
  let anaLima: number;
  let anaHifenLima: number;
  let saoPaulo: number;
  let meiaLuaId: number;
  let meiaLuaLoyalty: LoyaltyEnd;
  let refusedAtLimit: number;

  beforeAll(async () => {
    anaLima = await ensureClub('anaLima');
    anaHifenLima = await ensureClub('anaHifenLima');
    saoPaulo = await ensureClub('saoPaulo');
    meiaLuaId = await createPlayerId(MEIA_LUA);
    await setCondition(meiaLuaId, 'MAL_CONDICIONADO');
    refusedAtLimit = await createPlayerId(
      playerWithOverall({
        name: 'Custo Quarenta Dois e Um',
        overall: 74,
        potential: 91,
        age: 20,
      }),
    );
    await editPlayerFields(refusedAtLimit, { age: 33 });
  });

  it('RN12 e RN13: compra do Meia Lua MAL_CONDICIONADO paga o valor de mercado 37,00 (não o valor base 40,00), taxa 1,85, custo 38,85 e deixa o caixa em 261,15', async () => {
    meiaLuaLoyalty = loyaltyEndFromNow(120 * DAY + 2 * MINUTE);
    await expectPurchase({
      playerId: meiaLuaId,
      clubId: anaLima,
      valueCents: 3700,
      cashBeforeCents: 30000,
      loyalty: meiaLuaLoyalty,
      playerName: 'Meia Lua',
    });
  });

  it('RN12: depois da compra o jogador está no elenco, com club_id, e o contrato ATIVO aparece em GET /clubs/{id}', async () => {
    expect((await getPlayer(meiaLuaId)).club_id).toBe(anaLima);
    const club = await getClub(anaLima);
    expect(club).toMatchObject({
      cash: 261.15,
      squad_value: 37,
      net_worth: 298.15,
    });
    const players = objects(club.players);
    expect(players).toHaveLength(1);
    expect(players[0]).toMatchObject({
      id: meiaLuaId,
      name: 'Meia Lua',
      club_id: anaLima,
      market_value: 37,
      contract: {
        purchase_value: 37,
        loyalty_until: meiaLuaLoyalty.expected,
        remaining_days: remainingDays(meiaLuaLoyalty.epochMs, Date.now()),
        penalty_rate: 10,
      },
    });
  });

  it('RN12 e RN17: a compra grava a transação COMPRA no histórico do clube', async () => {
    const history = obj((await api.get(`/clubs/${anaLima}/transactions`)).body);
    const data = objects(history.data);
    expect(data).toHaveLength(1);
    expect(data[0]).toMatchObject({
      club_id: anaLima,
      player_id: meiaLuaId,
      player_name: 'Meia Lua',
      type: 'COMPRA',
      value: 37,
      fee: 1.85,
      penalty: 0,
      profit: null,
      cash_change: -38.85,
    });
  });

  it('RN13: valor 28,00 não paga taxa', async () => {
    const playerId = await createPlayerId(
      playerWithOverall({ name: 'Valor Vinte Oito', overall: 69 }),
    );
    await expectPurchase({
      playerId,
      clubId: anaLima,
      valueCents: 2800,
      cashBeforeCents: 26115,
      loyalty: loyaltyEndFromNow(30 * DAY),
      playerName: 'Valor Vinte Oito',
    });
  });

  it('RN13: valor 30,00 não paga taxa (não é maior que 30,00)', async () => {
    const playerId = await createPlayerId(
      playerWithOverall({ name: 'Valor Trinta', overall: 70 }),
    );
    await expectPurchase({
      playerId,
      clubId: anaLima,
      valueCents: 3000,
      cashBeforeCents: 23315,
      loyalty: loyaltyEndFromNow(30 * DAY),
      playerName: 'Valor Trinta',
    });
  });

  it('RN13: valor 30,01 paga taxa 1,50 (1,5005 arredondado) e custa 31,51', async () => {
    const playerId = await createPlayerId(
      playerWithOverall({
        name: 'Valor Trinta e Um Centavo',
        overall: 66,
        potential: 90,
        age: 20,
      }),
    );
    expect((await getPlayer(playerId)).market_value).toBe(30.01);
    await expectPurchase({
      playerId,
      clubId: anaLima,
      valueCents: 3001,
      cashBeforeCents: 20315,
      loyalty: loyaltyEndFromNow(30 * DAY),
      playerName: 'Valor Trinta e Um Centavo',
    });
    expect((await getClub(anaLima)).cash).toBe(171.64);
  });

  it('RN13: três compras levam o caixa do Ana-Lima EC a 84,00 (limite exato de 42,00)', async () => {
    const steps: [string, number, number, number][] = [
      ['Custo Cento e Trinta', 89, 12400, 30000],
      ['Custo Setenta e Nove', 81, 7600, 16980],
      ['Custo Seis', 52, 600, 9000],
    ];
    for (const [name, overall, valueCents, cashBefore] of steps) {
      const playerId = await createPlayerId(
        playerWithOverall({ name, overall }),
      );
      await expectPurchase({
        playerId,
        clubId: anaHifenLima,
        valueCents,
        cashBeforeCents: cashBefore,
        loyalty: loyaltyEndFromNow(60 * DAY),
        playerName: name,
      });
    }
    expect((await getClub(anaHifenLima)).cash).toBe(84);
  });

  it('RN13: custo 42,01 (um centavo acima de 50% de 84,00) → 409, sem gravar', async () => {
    expect((await getPlayer(refusedAtLimit)).market_value).toBe(40.01);
    await expectRefusal(
      409,
      () =>
        api.post(`/players/${refusedAtLimit}/buy`, {
          club_id: anaHifenLima,
          loyalty_until: loyaltyEndFromNow(60 * DAY).sent,
        }),
      observe.all(
        observe.club(anaHifenLima),
        observe.player(refusedAtLimit),
        observe.transactions(anaHifenLima),
      ),
    );
  });

  it('RN13: custo 42,00 igual a 50% de 84,00 é aceito e deixa o caixa em 42,00', async () => {
    const playerId = await createPlayerId(
      playerWithOverall({ name: 'Custo Quarenta Dois', overall: 75 }),
    );
    await expectPurchase({
      playerId,
      clubId: anaHifenLima,
      valueCents: 4000,
      cashBeforeCents: 8400,
      loyalty: loyaltyEndFromNow(60 * DAY),
      playerName: 'Custo Quarenta Dois',
    });
    expect((await getClub(anaHifenLima)).cash).toBe(42);
  });

  it('RN13: três compras levam o caixa do São-Paulo F.C. a 84,01 (limite 42,005, sem arredondar)', async () => {
    const veteran = await createPlayerId(
      playerWithOverall({ name: 'Custo Cento Trinta e Quatro', overall: 92 }),
    );
    await editPlayerFields(veteran, { age: 33 });
    expect((await getPlayer(veteran)).market_value).toBe(127.8);
    await expectPurchase({
      playerId: veteran,
      clubId: saoPaulo,
      valueCents: 12780,
      cashBeforeCents: 30000,
      loyalty: loyaltyEndFromNow(60 * DAY),
      playerName: 'Custo Cento Trinta e Quatro',
    });
    const second = await createPlayerId(
      playerWithOverall({ name: 'Custo Setenta e Nove Bis', overall: 81 }),
    );
    await expectPurchase({
      playerId: second,
      clubId: saoPaulo,
      valueCents: 7600,
      cashBeforeCents: 16581,
      loyalty: loyaltyEndFromNow(60 * DAY),
      playerName: 'Custo Setenta e Nove Bis',
    });
    const third = await createPlayerId(
      playerWithOverall({ name: 'Custo Dois', overall: 44 }),
    );
    await expectPurchase({
      playerId: third,
      clubId: saoPaulo,
      valueCents: 200,
      cashBeforeCents: 8601,
      loyalty: loyaltyEndFromNow(60 * DAY),
      playerName: 'Custo Dois',
    });
    expect((await getClub(saoPaulo)).cash).toBe(84.01);
  });

  it('RN13: com limite 42,005, custo 42,01 → 409 e custo 42,00 é aceito', async () => {
    await expectRefusal(
      409,
      () =>
        api.post(`/players/${refusedAtLimit}/buy`, {
          club_id: saoPaulo,
          loyalty_until: loyaltyEndFromNow(60 * DAY).sent,
        }),
      observe.all(observe.club(saoPaulo), observe.player(refusedAtLimit)),
    );
    const accepted = await createPlayerId(
      playerWithOverall({ name: 'Custo Quarenta Dois Bis', overall: 75 }),
    );
    await expectPurchase({
      playerId: accepted,
      clubId: saoPaulo,
      valueCents: 4000,
      cashBeforeCents: 8401,
      loyalty: loyaltyEndFromNow(60 * DAY),
      playerName: 'Custo Quarenta Dois Bis',
    });
    expect((await getClub(saoPaulo)).cash).toBe(42.01);
  });
});

describe('B11 compra recusada: jogador com clube, excluído, elenco cheio e club_id inválido ou inexistente (RN09, RN12, RN14, V8)', () => {
  let anaLima: number;
  let anaHifenLima: number;
  let vilaNova: number;
  let freePlayer: number;

  beforeAll(async () => {
    anaLima = await ensureClub('anaLima');
    anaHifenLima = await ensureClub('anaHifenLima');
    vilaNova = await ensureClub('vilaNova');
    freePlayer = await createPlayerId(cheap('Livre Esperando'));
  });

  const loyalty = () => loyaltyEndFromNow(30 * DAY).sent;

  it('RN12: jogador que já tem clube → 409, sem gravar', async () => {
    const squad = objects((await getClub(anaLima)).players);
    const owned = id(squad[0].id);
    await expectRefusal(
      409,
      () =>
        api.post(`/players/${owned}/buy`, {
          club_id: anaHifenLima,
          loyalty_until: loyalty(),
        }),
      observe.all(
        observe.club(anaLima),
        observe.club(anaHifenLima),
        observe.player(owned),
      ),
    );
  });

  it('RN09 e V8: jogador excluído → 404, sem gravar', async () => {
    const deleted = await createPlayerId(cheap('Excluído Antes'));
    await deletePlayer(deleted);
    await expectRefusal(
      404,
      () =>
        api.post(`/players/${deleted}/buy`, {
          club_id: anaLima,
          loyalty_until: loyalty(),
        }),
      observe.all(observe.club(anaLima), observe.transactions(anaLima)),
    );
  });

  it('V8: jogador inexistente → 404', async () => {
    await expectRefusal(
      404,
      () =>
        api.post('/players/999999/buy', {
          club_id: anaLima,
          loyalty_until: loyalty(),
        }),
      observe.club(anaLima),
    );
  });

  it('RN14: o 13º jogador do elenco → 409, sem gravar', async () => {
    for (let index = 0; index < SQUAD_LIMIT; index++) {
      const playerId = await createPlayerId(
        cheap(`Reserva ${'ABCDEFGHIJKL'[index]} Vila`),
      );
      await buy(playerId, vilaNova, loyaltyEndFromNow(90 * DAY));
    }
    const club = await getClub(vilaNova);
    expect(objects(club.players)).toHaveLength(SQUAD_LIMIT);
    expect(club.cash).toBe(288);
    const thirteenth = await createPlayerId(cheap('Reserva Treze Vila'));
    await expectRefusal(
      409,
      () =>
        api.post(`/players/${thirteenth}/buy`, {
          club_id: vilaNova,
          loyalty_until: loyalty(),
        }),
      observe.all(
        observe.club(vilaNova),
        observe.player(thirteenth),
        observe.transactions(vilaNova),
      ),
    );
  });

  it.each<[string, unknown]>([
    ['0', 0],
    ['-1', -1],
    ['"1" (texto)', '1'],
    ['1.5', 1.5],
    ['nulo', null],
  ])('Limites e V2: club_id %s → 400, sem gravar', async (_label, clubId) => {
    await expectRefusal(
      400,
      () =>
        api.post(`/players/${freePlayer}/buy`, {
          club_id: clubId,
          loyalty_until: loyalty(),
        }),
      observe.all(observe.player(freePlayer), observe.clubs()),
    );
  });

  it('V6: club_id ausente → 400', async () => {
    await expectRefusal(
      400,
      () =>
        api.post(`/players/${freePlayer}/buy`, { loyalty_until: loyalty() }),
      observe.all(observe.player(freePlayer), observe.clubs()),
    );
  });

  it('V1: corpo da compra que não é objeto → 400', async () => {
    await expectRefusal(
      400,
      () => api.post(`/players/${freePlayer}/buy`, []),
      observe.all(observe.player(freePlayer), observe.clubs()),
    );
  });

  it('V8: club_id inexistente → 404, sem gravar', async () => {
    await expectRefusal(
      404,
      () =>
        api.post(`/players/${freePlayer}/buy`, {
          club_id: 999999,
          loyalty_until: loyalty(),
        }),
      observe.all(observe.player(freePlayer), observe.clubs()),
    );
  });
});

describe('B12 fim da fidelidade: formato da RN01, futuro e até 1.095 dias (RN01, Limites de cada campo)', () => {
  let anaLima: number;
  let freePlayer: number;

  beforeAll(async () => {
    anaLima = await ensureClub('anaLima');
    freePlayer = await createPlayerId(cheap('Fidelidade Pendente'));
  });

  const refusedLoyalty = (loyaltyUntil: unknown) =>
    expectRefusal(
      400,
      () =>
        api.post(`/players/${freePlayer}/buy`, {
          club_id: anaLima,
          loyalty_until: loyaltyUntil,
        }),
      observe.all(observe.player(freePlayer), observe.club(anaLima)),
    );

  const nextYear = new Date().getUTCFullYear() + 1;
  const future = requestStamp(Date.now() + 100 * DAY);

  it.each<[string, () => unknown]>([
    ['com segundos', () => `${future}:00`],
    ['com Z no lugar de -03:00', () => future.replace('-03:00', 'Z')],
    ['sem o -03:00', () => future.replace('-03:00', '')],
    ['com +00:00', () => future.replace('-03:00', '+00:00')],
    ['com -0300', () => future.replace('-03:00', '-0300')],
    ['com espaço no lugar do T', () => future.replace('T', ' ')],
    ['só a data', () => future.slice(0, 10)],
    [
      'dia inexistente (30 de fevereiro)',
      () => `${nextYear}-02-30T10:15-03:00`,
    ],
    ['hora inexistente (24:00)', () => `${nextYear}-03-02T24:00-03:00`],
    ['minuto inexistente (10:60)', () => `${nextYear}-03-02T10:60-03:00`],
    ['mês inexistente (13)', () => `${nextYear}-13-01T10:15-03:00`],
    ['número no lugar do texto', () => Date.now() + 100 * DAY],
    ['texto vazio', () => ''],
    ['nulo', () => null],
  ])('RN01: loyalty_until %s → 400, sem gravar', async (_label, value) => {
    await refusedLoyalty(value());
  });

  it('V6: loyalty_until ausente → 400', async () => {
    await expectRefusal(
      400,
      () => api.post(`/players/${freePlayer}/buy`, { club_id: anaLima }),
      observe.all(observe.player(freePlayer), observe.club(anaLima)),
    );
  });

  it('Limites: fim da fidelidade no passado → 400', async () => {
    await refusedLoyalty(requestStamp(floorMinute(Date.now()) - MINUTE));
    await refusedLoyalty(requestStamp(Date.now() - 365 * DAY));
  });

  it('Limites: fim da fidelidade no minuto atual (não é depois do momento da compra) → 400', async () => {
    await refusedLoyalty(requestStamp(floorMinute(Date.now())));
  });

  it('Limites: fim da fidelidade além de 1.095 dias → 400', async () => {
    await refusedLoyalty(
      requestStamp(
        ceilMinute(Date.now()) + MAX_LOYALTY_DAYS * DAY + 2 * MINUTE,
      ),
    );
  });

  it('Limites e RN01: fim da fidelidade um minuto antes de 1.095 dias é aceito e volta com segundos', async () => {
    const loyalty = loyaltyEndAt(
      floorMinute(Date.now()) + MAX_LOYALTY_DAYS * DAY - MINUTE,
    );
    const transaction = await buy(freePlayer, anaLima, loyalty);
    expect(obj(transaction.contract).loyalty_until).toBe(loyalty.expected);
    expect(loyalty.expected).toMatch(RESPONSE_STAMP);
  });

  it('RN01: fim da fidelidade daqui a dois minutos (futuro próximo) é aceito', async () => {
    const soon = await createPlayerId(cheap('Fidelidade Curta'));
    const loyalty = loyaltyEndAt(floorMinute(Date.now()) + 2 * MINUTE);
    const transaction = await buy(soon, anaLima, loyalty);
    expect(obj(transaction.contract).loyalty_until).toBe(loyalty.expected);
  });
});

describe('B13 sequência de compras conferida pelas respostas e por GET /clubs/{id} (RN02 a RN05, RN11, RN13, RN15)', () => {
  interface Signing {
    name: string;
    position: 'GOL' | 'ZAG' | 'LAT' | 'MEI' | 'ATA';
    overall: number;
    age: number;
    agility: number;
    condition: Condition;
    valueCents: number;
    loyaltyOffset: number;
    expectedDays: number;
  }

  const signings: Signing[] = [
    {
      name: 'Rafael Tavares',
      position: 'GOL',
      overall: 83,
      age: 27,
      agility: 85,
      condition: 'MAL_CONDICIONADO',
      valueCents: 8140,
      loyaltyOffset: 366 * DAY + 3 * MINUTE,
      expectedDays: 367,
    },
    {
      name: 'Bruno Siqueira',
      position: 'ZAG',
      overall: 76,
      age: 34,
      agility: 20,
      condition: 'DOENTE',
      valueCents: 2760,
      loyaltyOffset: 61 * DAY + 3 * MINUTE,
      expectedDays: 62,
    },
    {
      name: 'Caio Albuquerque',
      position: 'MEI',
      overall: 76,
      age: 25,
      agility: 50,
      condition: 'APTO',
      valueCents: 4600,
      loyaltyOffset: 17 * DAY + 3 * MINUTE,
      expectedDays: 18,
    },
    {
      name: 'Júlio Prates',
      position: 'ATA',
      overall: 43,
      age: 36,
      agility: 50,
      condition: 'DOENTE',
      valueCents: 100,
      loyaltyOffset: 10 * DAY + 2 * HOUR,
      expectedDays: 11,
    },
    {
      name: 'Ana Zagueira',
      position: 'ZAG',
      overall: 70,
      age: 25,
      agility: 50,
      condition: 'APTO',
      valueCents: 3000,
      loyaltyOffset: 200 * DAY + 3 * MINUTE,
      expectedDays: 201,
    },
  ];

  let tubaroes: number;
  let cash = 30000;
  const contracts: {
    playerId: number;
    signing: Signing;
    loyalty: LoyaltyEnd;
  }[] = [];

  beforeAll(async () => {
    tubaroes = await ensureClub('tubaroes');
    expect((await getClub(tubaroes)).cash).toBe(300);
  });

  it.each(signings)(
    'RN13: compra de $name ($position, $condition, agilidade $agility, $age anos) por $valueCents centavos com a taxa da regra',
    async (signing) => {
      const playerId = await createPlayerId(
        playerWithOverall({
          name: signing.name,
          position: signing.position,
          overall: signing.overall,
          age: signing.age,
          agility: signing.agility,
        }),
      );
      if (signing.condition !== 'APTO') {
        await setCondition(playerId, signing.condition);
      }
      expect((await getPlayer(playerId)).market_value).toBe(
        money(signing.valueCents),
      );
      const loyalty = loyaltyEndFromNow(signing.loyaltyOffset);
      await expectPurchase({
        playerId,
        clubId: tubaroes,
        valueCents: signing.valueCents,
        cashBeforeCents: cash,
        loyalty,
        playerName: signing.name,
      });
      cash -= signing.valueCents + purchaseFee(signing.valueCents);
      contracts.push({ playerId, signing, loyalty });
    },
  );

  it('RN13: o caixa depois das cinco compras é 107,63', () => {
    expect(money(cash)).toBe(107.63);
  });

  it('RN11: GET /clubs/{id} traz caixa 107,63, valor do elenco 186,00 e patrimônio 293,63', async () => {
    expect(await getClub(tubaroes)).toMatchObject({
      cash: 107.63,
      squad_value: 186,
      net_worth: 293.63,
    });
  });

  it('RN11: o elenco vem na ordem GOL, ZAG, LAT, MEI, ATA e, na mesma posição, por nome', async () => {
    const players = objects((await getClub(tubaroes)).players);
    expect(players.map((player) => player.name)).toEqual([
      'Rafael Tavares',
      'Ana Zagueira',
      'Bruno Siqueira',
      'Caio Albuquerque',
      'Júlio Prates',
    ]);
  });

  it('RN11 e RN15: cada jogador do elenco traz o valor de mercado e o contrato com fim da fidelidade, dias restantes e percentual de multa', async () => {
    const players = objects((await getClub(tubaroes)).players);
    for (const { playerId, signing, loyalty } of contracts) {
      const player = players.find((item) => item.id === playerId);
      expect(player).toMatchObject({
        name: signing.name,
        position: signing.position,
        condition: signing.condition,
        club_id: tubaroes,
        market_value: money(signing.valueCents),
        contract: {
          purchase_value: money(signing.valueCents),
          loyalty_until: loyalty.expected,
          remaining_days: signing.expectedDays,
          penalty_rate: penaltyRate(signing.expectedDays),
        },
      });
      expect(remainingDays(loyalty.epochMs, Date.now())).toBe(
        signing.expectedDays,
      );
    }
  });

  it('RN17: 300,00 + soma de cash_change das cinco compras = 107,63', async () => {
    const data = objects(
      obj((await api.get(`/clubs/${tubaroes}/transactions`)).body).data,
    );
    expect(data).toHaveLength(5);
    const total = data.reduce(
      (sum, item) => sum + cents(num(item.cash_change)),
      30000,
    );
    expect(money(total)).toBe(107.63);
  });
});
