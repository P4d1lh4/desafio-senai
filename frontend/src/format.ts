const moneyFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'negative',
})

const signedMoneyFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
})

const API_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):\d{2}-03:00$/

export function formatMoney(value: number): string {
  return moneyFormatter.format(value)
}

export function formatSignedMoney(value: number): string {
  return signedMoneyFormatter.format(value)
}

export function formatSignedNumber(value: number): string {
  return value > 0 ? `+${value}` : String(value)
}

export function formatPercent(rate: number): string {
  return `${rate}%`
}

export function formatDateTime(apiDateTime: string): string {
  const parts = API_DATE_TIME.exec(apiDateTime)
  if (!parts) {
    return apiDateTime
  }
  const [, year, month, day, hour, minute] = parts
  return `${day}/${month}/${year} ${hour}:${minute}`
}

export function toBrasiliaDateTime(localDateTime: string): string {
  return `${localDateTime}-03:00`
}
