export interface Band<T> {
  readonly upTo: number;
  readonly value: T;
}

export function pickBand<T>(bands: readonly Band<T>[], amount: number): T {
  const band = bands.find(({ upTo }) => amount <= upTo);
  if (band === undefined) {
    throw new RangeError(`Nenhuma faixa cobre o valor ${amount}.`);
  }
  return band.value;
}
