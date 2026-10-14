import { CSV_HEADER, csvFields, csvMoney, csvName, parseCsv } from './csv';

describe('RN18 leitura do CSV nos bytes', () => {
  it('lê o exemplo do enunciado linha a linha', () => {
    const text =
      `${CSV_HEADER}\n` +
      '2026-11-05T16:40:00-03:00;VENDA;Meia Lua;40,00;0,30;4,00;3,00;35,70\n' +
      '2026-11-02T10:15:00-03:00;COMPRA;Meia Lua;37,00;1,85;0,00;;-38,85\n';
    const document = parseCsv(Buffer.from(text, 'utf8'));
    expect(document).toEqual({
      hasBom: false,
      hasCarriageReturn: false,
      endsWithLineFeed: true,
      lines: text.slice(0, -1).split('\n'),
    });
    expect(csvFields(document.lines[2])).toEqual([
      '2026-11-02T10:15:00-03:00',
      'COMPRA',
      'Meia Lua',
      '37,00',
      '1,85',
      '0,00',
      '',
      '-38,85',
    ]);
  });

  it('detecta BOM, CRLF e a falta do LF final', () => {
    const bom = Buffer.from([0xef, 0xbb, 0xbf]);
    const document = parseCsv(
      Buffer.concat([bom, Buffer.from(`${CSV_HEADER}\r\nlinha`, 'utf8')]),
    );
    expect(document.hasBom).toBe(true);
    expect(document.hasCarriageReturn).toBe(true);
    expect(document.endsWithLineFeed).toBe(false);
  });

  it('um arquivo vazio não tem linhas', () => {
    expect(parseCsv(Buffer.alloc(0)).lines).toEqual([]);
  });

  it('desfaz as aspas duplicadas do nome', () => {
    expect(csvFields('x;"Zé ""Foguete"" Lima";y')).toEqual([
      'x',
      'Zé "Foguete" Lima',
      'y',
    ]);
    expect(csvFields('x;"Bento; Alves";y')).toEqual(['x', 'Bento; Alves', 'y']);
  });

  it('escreve nomes e valores como a regra manda', () => {
    expect(csvName('Zé "Foguete" Lima')).toBe('"Zé ""Foguete"" Lima"');
    expect(csvName('Bento; Alves')).toBe('"Bento; Alves"');
    expect(csvName('Meia Lua')).toBe('Meia Lua');
    expect(csvMoney(40)).toBe('40,00');
    expect(csvMoney(-38.85)).toBe('-38,85');
  });
});
