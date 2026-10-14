import { CSV_HEADER, csvFields, parseCsv } from '../support/csv';
import {
  DAY,
  HOUR,
  MINUTE,
  loyaltyEndFromNow,
  parseResponseStamp,
} from '../support/dates';
import { playerWithOverall } from '../support/factories';
import {
  api,
  contentType,
  expectJsonContentType,
  type ApiResponse,
} from '../support/http';
import { id, num, obj, objects, str, type JsonObject } from '../support/json';
import { cents, money } from '../support/money';
import { expectRefusalBody } from '../support/refusal';
import {
  buy,
  createPlayerId,
  deletePlayer,
  editPlayerFields,
  ensureClub,
  getClub,
  sell,
  setCondition,
} from '../support/world';

interface Summary {
  total_spent: number;
  total_received: number;
  total_fees: number;
  total_penalties: number;
  total_profit: number;
}

function summaryOf(data: JsonObject[]): Summary {
  const totals = { spent: 0, received: 0, fees: 0, penalties: 0, profit: 0 };
  for (const item of data) {
    totals.fees += cents(num(item.fee));
    if (item.type === 'COMPRA') {
      totals.spent += cents(num(item.value)) + cents(num(item.fee));
    } else {
      totals.received += cents(num(item.cash_change));
      totals.penalties += cents(num(item.penalty));
      totals.profit += cents(num(item.profit));
    }
  }
  return {
    total_spent: money(totals.spent),
    total_received: money(totals.received),
    total_fees: money(totals.fees),
    total_penalties: money(totals.penalties),
    total_profit: money(totals.profit),
  };
}

async function history(
  clubId: number,
  query = '',
): Promise<{ data: JsonObject[]; summary: Summary }> {
  const response = await api.get(
    `/clubs/${clubId}/transactions${query ? `?${query}` : ''}`,
  );
  expect(response.status).toBe(200);
  const body = obj(response.body);
  return {
    data: objects(body.data),
    summary: obj(body.summary) as unknown as Summary,
  };
}

describe('B18 histórico: ordem, valores do momento, jogador excluído, conciliação, filtros e summary (RN09, RN17)', () => {
  let mangue: number;
  let tradedPlayer: number;
  let tradedName: string;

  beforeAll(async () => {
    mangue = await ensureClub('mangue');
    const { data } = await history(mangue, 'type=VENDA');
    const lastSale = data[0];
    tradedPlayer = id(lastSale.player_id);
    tradedName = str(lastSale.player_name);
  });

  it('RN17: o histórico vem da transação mais recente para a mais antiga, com id decrescente no mesmo instante', async () => {
    const { data } = await history(mangue);
    expect(data.length).toBeGreaterThanOrEqual(26);
    for (let index = 1; index < data.length; index++) {
      const newer = parseResponseStamp(str(data[index - 1].created_at));
      const older = parseResponseStamp(str(data[index].created_at));
      expect(newer).toBeGreaterThanOrEqual(older);
      if (newer === older) {
        expect(id(data[index - 1].id)).toBeGreaterThan(id(data[index].id));
      }
    }
  });

  it('RN17: cada transação traz id, club_id, player_id, player_name, type, value, fee, penalty, profit, cash_change e created_at', async () => {
    const { data } = await history(mangue);
    for (const item of data) {
      expect(item.club_id).toBe(mangue);
      expect(['COMPRA', 'VENDA']).toContain(item.type);
      expect(typeof item.id).toBe('number');
      expect(typeof item.player_id).toBe('number');
      expect(typeof item.player_name).toBe('string');
      expect(typeof item.value).toBe('number');
      expect(typeof item.fee).toBe('number');
      expect(typeof item.penalty).toBe('number');
      expect(typeof item.cash_change).toBe('number');
      expect(item.type === 'COMPRA' ? item.profit : typeof item.profit).toBe(
        item.type === 'COMPRA' ? null : 'number',
      );
      parseResponseStamp(str(item.created_at));
    }
  });

  it('RN17: 300,00 + soma de cash_change = caixa atual do clube', async () => {
    const { data } = await history(mangue);
    const total = data.reduce(
      (sum, item) => sum + cents(num(item.cash_change)),
      30000,
    );
    expect(money(total)).toBe((await getClub(mangue)).cash);
  });

  it('RN17: renomear o jogador pelo PUT não muda o nome nem os valores gravados nas transações', async () => {
    const before = await history(mangue);
    await editPlayerFields(tradedPlayer, { name: `${tradedName} Renomeado` });
    const after = await history(mangue);
    expect(after.data).toEqual(before.data);
    const own = after.data.filter((item) => item.player_id === tradedPlayer);
    expect(own).toHaveLength(2);
    for (const item of own) {
      expect(item.player_name).toBe(tradedName);
    }
  });

  it('RN17: o filtro type=COMPRA traz só compras e o summary soma só elas', async () => {
    const { data, summary } = await history(mangue, 'type=COMPRA');
    expect(data.length).toBeGreaterThanOrEqual(13);
    expect(data.every((item) => item.type === 'COMPRA')).toBe(true);
    expect(summary).toMatchObject({
      ...summaryOf(data),
      total_received: 0,
      total_penalties: 0,
      total_profit: 0,
    });
  });

  it('RN17: o filtro type=VENDA traz só vendas e total_spent é 0,00', async () => {
    const { data, summary } = await history(mangue, 'type=VENDA');
    expect(data.length).toBeGreaterThanOrEqual(13);
    expect(data.every((item) => item.type === 'VENDA')).toBe(true);
    expect(summary).toMatchObject({ ...summaryOf(data), total_spent: 0 });
    expect(summary.total_penalties).toBeGreaterThan(0);
    expect(summary.total_profit).toBeGreaterThan(0);
  });

  it('RN17: type=COMPRA,VENDA traz todas as transações e o summary completo', async () => {
    const all = await history(mangue);
    const both = await history(mangue, 'type=COMPRA,VENDA');
    expect(both.data).toEqual(all.data);
    expect(both.summary).toMatchObject(summaryOf(all.data));
    expect(all.summary).toMatchObject(summaryOf(all.data));
  });

  it('RN17: o filtro player_id traz as transações do jogador e o summary respeita o filtro', async () => {
    const { data, summary } = await history(
      mangue,
      `player_id=${tradedPlayer}`,
    );
    expect(data).toHaveLength(2);
    expect(data.map((item) => item.type)).toEqual(['VENDA', 'COMPRA']);
    expect(summary).toMatchObject(summaryOf(data));
  });

  it('RN17: type e player_id combinados', async () => {
    const { data, summary } = await history(
      mangue,
      `type=VENDA&player_id=${tradedPlayer}`,
    );
    expect(data).toHaveLength(1);
    expect(data[0].type).toBe('VENDA');
    expect(summary).toMatchObject({ ...summaryOf(data), total_spent: 0 });
  });

  it('RN17: jogador existente sem transações no clube → 200 com data vazio e summary zerado', async () => {
    const stranger = await createPlayerId(
      playerWithOverall({ name: 'Sem Negócios', overall: 50 }),
    );
    const { data, summary } = await history(mangue, `player_id=${stranger}`);
    expect(data).toEqual([]);
    expect(summary).toMatchObject({
      total_spent: 0,
      total_received: 0,
      total_fees: 0,
      total_penalties: 0,
      total_profit: 0,
    });
  });

  it('RN09 e RN17: as transações de um jogador excluído continuam no histórico', async () => {
    const before = await history(mangue);
    await deletePlayer(tradedPlayer);
    const after = await history(mangue);
    expect(after.data).toEqual(before.data);
    expect(
      after.data.filter((item) => item.player_id === tradedPlayer),
    ).toHaveLength(2);
  });

  it('RN09 e V8: player_id de jogador excluído no filtro → 404 com message', async () => {
    const response = await api.get(
      `/clubs/${mangue}/transactions?player_id=${tradedPlayer}`,
    );
    expectRefusalBody(response, 404);
    expectJsonContentType(response);
  });

  it('V8: player_id inexistente → 404 e clube inexistente → 404', async () => {
    expectRefusalBody(
      await api.get(`/clubs/${mangue}/transactions?player_id=999999`),
      404,
    );
    expectRefusalBody(await api.get('/clubs/999999/transactions'), 404);
    expectRefusalBody(await api.get('/clubs/abc/transactions'), 404);
  });

  it.each([
    'type=compra',
    'type=COMPRA,venda',
    'type=COMPRA,COMPRA',
    'type=',
    'type=COMPRA,%20VENDA',
    'type=TROCA',
    'type=COMPRA,',
    'player_id=abc',
    'player_id=0',
    'player_id=01',
    'player_id=1.5',
    'player_id=-1',
    'player_id=',
  ])('Filtros: %s no histórico → 400 com message', async (query) => {
    const response = await api.get(`/clubs/${mangue}/transactions?${query}`);
    expectRefusalBody(response, 400);
    expectJsonContentType(response);
  });
});

describe('B19 exportação CSV: bytes, cabeçalho, ordem, formato dos valores, nomes com ; e aspas, filtros e erros em JSON (RN18)', () => {
  let gavioes: number;
  let zebra: number;
  let caio: number;
  let ze: number;

  let deleted: number;
  const stamps: Record<'caioBuy' | 'zeBuy' | 'bentoBuy' | 'caioSell', string> =
    {
      caioBuy: '',
      zeBuy: '',
      bentoBuy: '',
      caioSell: '',
    };

  beforeAll(async () => {
    gavioes = await ensureClub('gavioes');
    zebra = await ensureClub('zebra');
    caio = await createPlayerId(
      playerWithOverall({ name: 'Caio Prado', overall: 75, agility: 85 }),
    );
    await setCondition(caio, 'MAL_CONDICIONADO');
    ze = await createPlayerId(
      playerWithOverall({ name: 'Zé "Foguete" Lima', overall: 1 }),
    );
    const bento = await createPlayerId(
      playerWithOverall({ name: 'Bento; Alves', overall: 1 }),
    );
    stamps.caioBuy = str(
      (
        await buy(
          caio,
          gavioes,
          loyaltyEndFromNow(116 * DAY + 17 * HOUR + 35 * MINUTE),
        )
      ).created_at,
    );
    stamps.zeBuy = str(
      (await buy(ze, gavioes, loyaltyEndFromNow(30 * DAY))).created_at,
    );
    stamps.bentoBuy = str(
      (await buy(bento, gavioes, loyaltyEndFromNow(30 * DAY))).created_at,
    );
    await setCondition(caio, 'APTO');
    stamps.caioSell = str((await sell(caio)).created_at);
    deleted = await createPlayerId(
      playerWithOverall({ name: 'Excluído Exportação', overall: 1 }),
    );
    await deletePlayer(deleted);
  });

  async function exportCsv(query = ''): Promise<ApiResponse> {
    const response = await api.get(
      `/clubs/${gavioes}/transactions/export${query ? `?${query}` : ''}`,
    );
    expect(response.status).toBe(200);
    expect(contentType(response)).toMatch(
      /^text\/csv(\s*;\s*charset=utf-8)?$/i,
    );
    return response;
  }

  const expectedRows = () => [
    `${stamps.caioSell};VENDA;Caio Prado;40,00;0,30;4,00;3,00;35,70`,
    `${stamps.bentoBuy};COMPRA;"Bento; Alves";1,00;0,00;0,00;;-1,00`,
    `${stamps.zeBuy};COMPRA;"Zé ""Foguete"" Lima";1,00;0,00;0,00;;-1,00`,
    `${stamps.caioBuy};COMPRA;Caio Prado;37,00;1,85;0,00;;-38,85`,
  ];

  it('RN18: a exportação responde 200 com text/csv, UTF-8 sem BOM, linhas terminadas em LF, inclusive a última', async () => {
    const response = await exportCsv();
    const document = parseCsv(response.bytes);
    expect(document.hasBom).toBe(false);
    expect(document.hasCarriageReturn).toBe(false);
    expect(document.endsWithLineFeed).toBe(true);
    expect(response.bytes.subarray(0, CSV_HEADER.length).toString('utf8')).toBe(
      CSV_HEADER,
    );
  });

  it('RN18: a primeira linha é o cabeçalho exato', async () => {
    const document = parseCsv((await exportCsv()).bytes);
    expect(document.lines[0]).toBe(CSV_HEADER);
  });

  it('RN18: uma linha por transação, na ordem do histórico, com 2 casas, vírgula decimal, sinal negativo e lucro vazio na compra', async () => {
    const document = parseCsv((await exportCsv()).bytes);
    expect(document.lines).toEqual([CSV_HEADER, ...expectedRows()]);
    const { data } = await history(gavioes);
    expect(data.map((item) => item.created_at)).toEqual([
      stamps.caioSell,
      stamps.bentoBuy,
      stamps.zeBuy,
      stamps.caioBuy,
    ]);
  });

  it('RN18: nomes com ; ou aspas vão entre aspas duplas, com cada aspa interna duplicada', async () => {
    const document = parseCsv((await exportCsv('type=COMPRA')).bytes);
    expect(document.lines).toHaveLength(4);
    expect(csvFields(document.lines[1])[2]).toBe('Bento; Alves');
    expect(csvFields(document.lines[2])[2]).toBe('Zé "Foguete" Lima');
    expect(document.lines[2]).toContain(';"Zé ""Foguete"" Lima";');
    expect(document.lines[3]).toContain(';Caio Prado;');
  });

  it('RN18: o filtro type=VENDA deixa só a venda', async () => {
    const document = parseCsv((await exportCsv('type=VENDA')).bytes);
    expect(document.lines).toEqual([CSV_HEADER, expectedRows()[0]]);
  });

  it('RN18: o filtro player_id deixa só as transações do jogador', async () => {
    const document = parseCsv((await exportCsv(`player_id=${ze}`)).bytes);
    expect(document.lines).toEqual([CSV_HEADER, expectedRows()[2]]);
  });

  it('RN18: sem transações que atendam ao filtro, só a linha de cabeçalho', async () => {
    const document = parseCsv(
      (await exportCsv(`type=VENDA&player_id=${ze}`)).bytes,
    );
    expect(document.lines).toEqual([CSV_HEADER]);
    expect(document.endsWithLineFeed).toBe(true);
  });

  it('RN18: clube sem transações exporta só a linha de cabeçalho, terminada em LF', async () => {
    const response = await api.get(`/clubs/${zebra}/transactions/export`);
    expect(response.status).toBe(200);
    expect(response.bytes.toString('utf8')).toBe(`${CSV_HEADER}\n`);
  });

  it('RN18: filtro inválido → 400 com message em JSON', async () => {
    const response = await api.get(
      `/clubs/${gavioes}/transactions/export?type=venda`,
    );
    expectRefusalBody(response, 400);
    expectJsonContentType(response);
    expectRefusalBody(
      await api.get(`/clubs/${gavioes}/transactions/export?player_id=abc`),
      400,
    );
  });

  it('RN18: jogador excluído ou inexistente no filtro → 404 em JSON', async () => {
    const response = await api.get(
      `/clubs/${gavioes}/transactions/export?player_id=${deleted}`,
    );
    expectRefusalBody(response, 404);
    expectJsonContentType(response);
    expectRefusalBody(
      await api.get(`/clubs/${gavioes}/transactions/export?player_id=999999`),
      404,
    );
  });

  it('RN18: clube inexistente → 404 em JSON', async () => {
    const response = await api.get('/clubs/999999/transactions/export');
    expectRefusalBody(response, 404);
    expectJsonContentType(response);
  });

  it('RN17: o histórico do Gaviões do Sertão concilia com o caixa', async () => {
    const { data } = await history(gavioes);
    const total = data.reduce(
      (sum, item) => sum + cents(num(item.cash_change)),
      30000,
    );
    expect(money(total)).toBe((await getClub(gavioes)).cash);
    expect(money(total)).toBe(money(30000 - 3885 - 100 - 100 + 3570));
  });
});
