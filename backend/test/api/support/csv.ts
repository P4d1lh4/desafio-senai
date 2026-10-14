export const CSV_HEADER =
  'data_hora;tipo;jogador;valor;taxa_ou_comissao;multa;lucro;variacao_caixa';

export interface CsvDocument {
  hasBom: boolean;
  hasCarriageReturn: boolean;
  endsWithLineFeed: boolean;
  lines: string[];
}

export function parseCsv(bytes: Buffer): CsvDocument {
  const hasBom =
    bytes.length >= 3 &&
    bytes[0] === 0xef &&
    bytes[1] === 0xbb &&
    bytes[2] === 0xbf;
  const text = bytes.toString('utf8');
  const endsWithLineFeed = text.endsWith('\n');
  const content = endsWithLineFeed ? text.slice(0, -1) : text;
  return {
    hasBom,
    hasCarriageReturn: text.includes('\r'),
    endsWithLineFeed,
    lines: content === '' ? [] : content.split('\n'),
  };
}

export function csvFields(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let quoted = false;
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (quoted) {
      if (char === '"' && line[index + 1] === '"') {
        current += '"';
        index++;
      } else if (char === '"') {
        quoted = false;
      } else {
        current += char;
      }
    } else if (char === '"' && current === '') {
      quoted = true;
    } else if (char === ';') {
      fields.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  fields.push(current);
  return fields;
}

export function csvMoney(value: number): string {
  return value.toFixed(2).replace('.', ',');
}

export function csvName(name: string): string {
  if (name.includes(';') || name.includes('"')) {
    return `"${name.replace(/"/g, '""')}"`;
  }
  return name;
}
