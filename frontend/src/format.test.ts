import { describe, expect, it } from 'vitest'
import {
  formatDateTime,
  formatMoney,
  formatPercent,
  formatSignedMoney,
  formatSignedNumber,
  toBrasiliaDateTime,
} from './format'

describe('formatMoney', () => {
  it.each([
    [1234.5, '1.234,50'],
    [37, '37,00'],
    [0.39, '0,39'],
    [-7.5, '-7,50'],
    [-0, '0,00'],
  ])('shows %d as %s, with 2 decimals and a decimal comma', (value, text) => {
    expect(formatMoney(value)).toBe(text)
  })
})

describe('formatSignedMoney', () => {
  it.each([
    [35.7, '+35,70'],
    [-38.85, '-38,85'],
    [0, '0,00'],
  ])('shows %d as %s', (value, text) => {
    expect(formatSignedMoney(value)).toBe(text)
  })
})

describe('formatSignedNumber', () => {
  it.each([
    [2, '+2'],
    [-1, '-1'],
    [0, '0'],
  ])('shows the goal difference %d as %s', (value, text) => {
    expect(formatSignedNumber(value)).toBe(text)
  })
})

describe('formatPercent', () => {
  it('shows the penalty rate with a percent sign', () => {
    expect(formatPercent(10)).toBe('10%')
  })
})

describe('formatDateTime', () => {
  it('reads the Brasília time written by the API, without converting it', () => {
    expect(formatDateTime('2026-11-02T23:15:00-03:00')).toBe('02/11/2026 23:15')
  })

  it('keeps a value outside the API format as it came', () => {
    expect(formatDateTime('2026-11-02T10:15:00Z')).toBe('2026-11-02T10:15:00Z')
  })
})

describe('toBrasiliaDateTime', () => {
  it('sends the typed date and time with the Brasília offset (RN01)', () => {
    expect(toBrasiliaDateTime('2027-03-02T10:15')).toBe(
      '2027-03-02T10:15-03:00',
    )
  })
})
