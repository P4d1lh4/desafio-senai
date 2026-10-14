import {
  DAY,
  HOUR,
  MINUTE,
  ceilMinute,
  floorMinute,
  loyaltyEndAt,
  loyaltyEndFromNow,
  RESPONSE_STAMP,
  sleep,
  type LoyaltyEnd,
} from '../support/dates';
import { playerWithOverall } from '../support/factories';
import { api } from '../support/http';
import { id, ids, num, obj, objects, str } from '../support/json';
import {
  cents,
  money,
  purchaseFee,
  sale,
  type Condition,
  type SaleExpectation,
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

let mangue: number;
let cash = 30000;

async function expectSale(
  playerId: number,
  expectation: SaleExpectation,
): Promise<ReturnType<typeof obj>> {
  const response = await api.post(`/players/${playerId}/sell`);
  expect(response.status).toBe(200);
  const transaction = obj(response.body);
  cash += cents(expectation.cashChange);
  expect(transaction).toMatchObject({
    club_id: mangue,
    player_id: playerId,
    type: 'VENDA',
    value: expectation.value,
    fee: expectation.fee,
    penalty: expectation.penalty,
    profit: expectation.profit,
    cash_change: expectation.cashChange,
    purchase_value: expectation.purchaseValue,
    remaining_days: expectation.remainingDays,
    penalty_rate: expectation.penaltyRate,
    contract_status: expectation.contractStatus,
    club_cash: money(cash),
  });
  expect(str(transaction.created_at)).toMatch(RESPONSE_STAMP);
  expect((await getPlayer(playerId)).club_id).toBeNull();
  expect((await getClub(mangue)).cash).toBe(money(cash));
  return transaction;
}

async function buyFor(
  playerId: number,
  valueCents: number,
  loyalty: LoyaltyEnd,
): Promise<void> {
  const transaction = await buy(playerId, mangue, loyalty);
  expect(transaction).toMatchObject({
    value: money(valueCents),
    fee: money(purchaseFee(valueCents)),
  });
  cash -= valueCents + purchaseFee(valueCents);
  expect(transaction.club_cash).toBe(money(cash));
}

async function transition(playerId: number, to: Condition): Promise<void> {
  const current = str((await getPlayer(playerId)).condition);
  if (current === 'DOENTE' && to === 'APTO') {
    await setCondition(playerId, 'MAL_CONDICIONADO');
  }
  await setCondition(playerId, to);
}

describe('B14 multa por fidelidade: dias arredondados para cima, faixas, teto de 10,00, RESCINDIDO e ENCERRADO (RN15)', () => {
  let endingSoon: { playerId: number; loyalty: LoyaltyEnd };

  beforeAll(async () => {
    mangue = await ensureClub('mangue');
    cash = cents(num((await getClub(mangue)).cash));
    expect(cash).toBe(30000);
  });

  async function fortyPlayer(name: string): Promise<number> {
    const playerId = await createPlayerId(
      playerWithOverall({ name, overall: 75 }),
    );
    expect((await getPlayer(playerId)).market_value).toBe(40);
    return playerId;
  }

  it('RN15: compra com fim da fidelidade daqui a dois minutos, para a venda ENCERRADO no fim da etapa', async () => {
    const playerId = await fortyPlayer('Venda Encerrada');
    const loyalty = loyaltyEndAt(floorMinute(Date.now()) + 2 * MINUTE);
    await buyFor(playerId, 4000, loyalty);
    endingSoon = { playerId, loyalty };
  });

  it('RN15: 200 dias → 200 dias restantes, 20% de 76,00 = 15,20 limitada ao teto de 10,00, contrato RESCINDIDO', async () => {
    const playerId = await createPlayerId(
      playerWithOverall({ name: 'Venda Teto', overall: 81 }),
    );
    await buyFor(playerId, 7600, loyaltyEndFromNow(200 * DAY));
    const expectation = sale(7600, 7600, 200);
    expect(expectation).toMatchObject({
      penalty: 10,
      penaltyRate: 20,
      cashChange: 66,
    });
    await expectSale(playerId, expectation);
  });

  it('RN15: 10 dias e 2 horas → 11 dias restantes, 5% = 2,00, RESCINDIDO', async () => {
    const playerId = await fortyPlayer('Venda Onze Dias');
    await buyFor(playerId, 4000, loyaltyEndFromNow(10 * DAY + 2 * HOUR));
    await expectSale(playerId, {
      ...sale(4000, 4000, 11),
      penalty: 2,
      penaltyRate: 5,
    });
  });

  it('RN15: 30 dias menos 2 minutos → 30 dias restantes, 5% = 2,00', async () => {
    const playerId = await fortyPlayer('Venda Trinta Dias');
    await buyFor(
      playerId,
      4000,
      loyaltyEndAt(floorMinute(Date.now()) + 30 * DAY - 2 * MINUTE),
    );
    await expectSale(playerId, {
      ...sale(4000, 4000, 30),
      penalty: 2,
      penaltyRate: 5,
    });
  });

  it('RN15: 30 dias e 2 minutos → 31 dias restantes, 10% = 4,00', async () => {
    const playerId = await fortyPlayer('Venda Trinta e Um Dias');
    await buyFor(
      playerId,
      4000,
      loyaltyEndAt(ceilMinute(Date.now()) + 30 * DAY + 2 * MINUTE),
    );
    await expectSale(playerId, {
      ...sale(4000, 4000, 31),
      penalty: 4,
      penaltyRate: 10,
    });
  });

  it('RN15: 180 dias menos 2 minutos → 180 dias restantes, 10% = 4,00', async () => {
    const playerId = await fortyPlayer('Venda Cento Oitenta Dias');
    await buyFor(
      playerId,
      4000,
      loyaltyEndAt(floorMinute(Date.now()) + 180 * DAY - 2 * MINUTE),
    );
    await expectSale(playerId, {
      ...sale(4000, 4000, 180),
      penalty: 4,
      penaltyRate: 10,
    });
  });

  it('RN15: 180 dias e 2 minutos → 181 dias restantes, 20% = 8,00', async () => {
    const playerId = await fortyPlayer('Venda Cento Oitenta e Um Dias');
    await buyFor(
      playerId,
      4000,
      loyaltyEndAt(ceilMinute(Date.now()) + 180 * DAY + 2 * MINUTE),
    );
    await expectSale(playerId, {
      ...sale(4000, 4000, 181),
      penalty: 8,
      penaltyRate: 20,
    });
  });

  it(
    'RN15: fidelidade já vencida → 0 dias, 0%, multa 0,00 e contrato ENCERRADO',
    async () => {
      const waitMs = endingSoon.loyalty.epochMs + 2_000 - Date.now();
      if (waitMs > 0) {
        await sleep(waitMs);
      }
      await expectSale(endingSoon.playerId, {
        ...sale(4000, 4000, 0),
        penalty: 0,
        penaltyRate: 0,
        contractStatus: 'ENCERRADO',
        cashChange: 40,
      });
    },
    4 * MINUTE,
  );
});

describe('B15 venda: lucro, comissão progressiva, crédito no caixa, jogador livre e transação VENDA (RN16)', () => {
  interface SaleCase {
    title: string;
    name: string;
    overall: number;
    potential?: number;
    registeredAt?: number;
    buyAgility: number;
    buyCondition: Condition;
    buyValue: number;
    sellAgility?: number;
    sellCondition: Condition;
    sellValue: number;
    loyaltyOffset: number;
    remainingDays: number;
    commission: number;
  }

  const cases: SaleCase[] = [
    {
      title:
        'lucro 3,00 → comissão 0,30 (a venda do Meia Lua do enunciado: multa 4,00 e crédito 35,70)',
      name: 'Meia Lua Vendido',
      overall: 75,
      buyAgility: 85,
      buyCondition: 'MAL_CONDICIONADO',
      buyValue: 3700,
      sellCondition: 'APTO',
      sellValue: 4000,
      loyaltyOffset: 116 * DAY + 17 * HOUR + 35 * MINUTE,
      remainingDays: 117,
      commission: 0.3,
    },
    {
      title:
        'lucro 15,00 → comissão 2,00 (10% de 10,00 + 20% de 5,00); multa de 20% limitada a 10,00',
      name: 'Lucro Quinze',
      overall: 85,
      buyAgility: 50,
      buyCondition: 'MAL_CONDICIONADO',
      buyValue: 8500,
      sellCondition: 'APTO',
      sellValue: 10000,
      loyaltyOffset: 200 * DAY + 3 * MINUTE,
      remainingDays: 201,
      commission: 2,
    },
    {
      title: 'lucro 10,00 → comissão 1,00 (fim da primeira faixa)',
      name: 'Lucro Dez',
      overall: 75,
      buyAgility: 20,
      buyCondition: 'MAL_CONDICIONADO',
      buyValue: 3000,
      sellCondition: 'APTO',
      sellValue: 4000,
      loyaltyOffset: 10 * DAY + 2 * HOUR,
      remainingDays: 11,
      commission: 1,
    },
    {
      title: 'lucro 10,01 → comissão 1,00 (1,002 arredondado)',
      name: 'Lucro Dez e Um',
      overall: 69,
      potential: 79,
      registeredAt: 20,
      buyAgility: 20,
      buyCondition: 'DOENTE',
      buyValue: 1848,
      sellAgility: 85,
      sellCondition: 'MAL_CONDICIONADO',
      sellValue: 2849,
      loyaltyOffset: 10 * DAY + 2 * HOUR,
      remainingDays: 11,
      commission: 1,
    },
    {
      title:
        'lucro 3,85 → comissão 0,39 (0,385 arredondado para longe do zero)',
      name: 'Lucro Três e Oitenta e Cinco',
      overall: 58,
      potential: 65,
      registeredAt: 20,
      buyAgility: 20,
      buyCondition: 'DOENTE',
      buyValue: 578,
      sellCondition: 'APTO',
      sellValue: 963,
      loyaltyOffset: 10 * DAY + 2 * HOUR,
      remainingDays: 11,
      commission: 0.39,
    },
    {
      title: 'prejuízo de 7,50 → comissão 0,00',
      name: 'Prejuízo Sete e Meio',
      overall: 70,
      buyAgility: 20,
      buyCondition: 'APTO',
      buyValue: 3000,
      sellCondition: 'MAL_CONDICIONADO',
      sellValue: 2250,
      loyaltyOffset: 200 * DAY + 3 * MINUTE,
      remainingDays: 201,
      commission: 0,
    },
  ];

  const sold: { playerId: number; name: string }[] = [];

  beforeAll(async () => {
    mangue = await ensureClub('mangue');
    cash = cents(num((await getClub(mangue)).cash));
  });

  it.each(cases)('RN16: $title', async (saleCase) => {
    const playerId = await createPlayerId(
      playerWithOverall({
        name: saleCase.name,
        overall: saleCase.overall,
        potential: saleCase.potential,
        age: saleCase.registeredAt ?? 25,
        agility: saleCase.buyAgility,
      }),
    );
    if (saleCase.registeredAt !== undefined) {
      await editPlayerFields(playerId, { age: 25 });
    }
    if (saleCase.buyCondition !== 'APTO') {
      await setCondition(playerId, saleCase.buyCondition);
    }
    expect((await getPlayer(playerId)).market_value).toBe(
      money(saleCase.buyValue),
    );
    await buyFor(
      playerId,
      saleCase.buyValue,
      loyaltyEndFromNow(saleCase.loyaltyOffset),
    );

    if (saleCase.sellAgility !== undefined) {
      await editPlayerFields(playerId, { agility: saleCase.sellAgility });
    }
    await transition(playerId, saleCase.sellCondition);
    expect((await getPlayer(playerId)).market_value).toBe(
      money(saleCase.sellValue),
    );

    const expectation = sale(
      saleCase.sellValue,
      saleCase.buyValue,
      saleCase.remainingDays,
    );
    expect(expectation.fee).toBe(saleCase.commission);
    expect(expectation.profit).toBe(
      money(saleCase.sellValue - saleCase.buyValue),
    );
    await expectSale(playerId, expectation);
    sold.push({ playerId, name: saleCase.name });
  });

  it('RN16: o jogador vendido volta a ficar livre e aparece em free=true', async () => {
    const { playerId, name } = sold[0];
    expect((await getPlayer(playerId)).club_id).toBeNull();
    const listing = await api.get(
      `/players?free=true&search=${encodeURIComponent(name)}`,
    );
    expect(listing.status).toBe(200);
    expect(ids(obj(listing.body).data)).toContain(playerId);
  });

  it('RN16 e RN17: a transação VENDA do Meia Lua aparece no histórico com os valores da venda', async () => {
    const { playerId } = sold[0];
    const history = obj(
      (await api.get(`/clubs/${mangue}/transactions?player_id=${playerId}`))
        .body,
    );
    const data = objects(history.data);
    expect(data).toHaveLength(2);
    expect(data[0]).toMatchObject({
      player_id: playerId,
      player_name: 'Meia Lua Vendido',
      type: 'VENDA',
      value: 40,
      fee: 0.3,
      penalty: 4,
      profit: 3,
      cash_change: 35.7,
    });
    expect(data[1]).toMatchObject({
      type: 'COMPRA',
      value: 37,
      fee: 1.85,
      cash_change: -38.85,
    });
  });

  it('RN16: o caixa do clube depois das vendas é 300,00 mais a soma de todos os cash_change', async () => {
    const history = obj((await api.get(`/clubs/${mangue}/transactions`)).body);
    const total = objects(history.data).reduce(
      (sum, item) => sum + cents(num(item.cash_change)),
      30000,
    );
    expect(money(total)).toBe(money(cash));
    expect((await getClub(mangue)).cash).toBe(money(cash));
  });
});

describe('B16 venda recusada e recompra pelo clube que vendeu (RN12, RN16, V8)', () => {
  let other: number;
  let soldPlayer: number;

  beforeAll(async () => {
    mangue = await ensureClub('mangue');
    other = await ensureClub('aguiasSemAcento');
    const history = obj(
      (await api.get(`/clubs/${mangue}/transactions?type=VENDA`)).body,
    );
    const lastSale = objects(history.data).find(
      (item) => item.player_name === 'Meia Lua Vendido',
    );
    soldPlayer = id(obj(lastSale).player_id);
  });

  it('RN16: jogador livre não pode ser vendido → 409, sem gravar', async () => {
    const freePlayer = await createPlayerId(
      playerWithOverall({ name: 'Livre Invendável', overall: 50 }),
    );
    await expectRefusal(
      409,
      () => api.post(`/players/${freePlayer}/sell`),
      observe.all(observe.player(freePlayer), observe.clubs()),
    );
  });

  it('RN09 e V8: jogador excluído → 404 na venda', async () => {
    const deleted = await createPlayerId(
      playerWithOverall({ name: 'Excluído Invendável', overall: 50 }),
    );
    await deletePlayer(deleted);
    await expectRefusal(
      404,
      () => api.post(`/players/${deleted}/sell`),
      observe.clubs(),
    );
  });

  it('V8: jogador inexistente → 404 na venda', async () => {
    await expectRefusal(
      404,
      () => api.post('/players/999999/sell'),
      observe.clubs(),
    );
  });

  it('RN12: o clube que vendeu o jogador não pode comprá-lo de novo → 409, sem gravar', async () => {
    await expectRefusal(
      409,
      () =>
        api.post(`/players/${soldPlayer}/buy`, {
          club_id: mangue,
          loyalty_until: loyaltyEndFromNow(30 * DAY).sent,
        }),
      observe.all(
        observe.club(mangue),
        observe.player(soldPlayer),
        observe.transactions(mangue),
      ),
    );
  });

  it('RN12: outro clube pode comprar o jogador vendido', async () => {
    const loyalty = loyaltyEndFromNow(30 * DAY);
    const transaction = await buy(soldPlayer, other, loyalty);
    expect(transaction).toMatchObject({
      club_id: other,
      player_id: soldPlayer,
      type: 'COMPRA',
      value: 40,
      fee: 2,
      club_cash: 258,
    });
    expect((await getPlayer(soldPlayer)).club_id).toBe(other);
  });
});
