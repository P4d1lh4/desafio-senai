import { z } from 'zod'

interface FieldRule {
  subject: string
  min: number
  max: number
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function collapseSpaces(text: string): string {
  return text.trim().replace(/ {2,}/g, ' ')
}

export function characterCount(text: string): number {
  return [...text].length
}

export function requiredText({ subject, min, max }: FieldRule) {
  return z
    .string({ error: `Informe ${subject}.` })
    .transform(collapseSpaces)
    .superRefine((text, context) => {
      const length = characterCount(text)
      if (length === 0) {
        context.addIssue({ code: 'custom', message: `Informe ${subject}.` })
      } else if (length < min || length > max) {
        context.addIssue({
          code: 'custom',
          message: `${capitalize(subject)} deve ter de ${min} a ${max} caracteres.`,
        })
      }
    })
}

export function integerInRange({ subject, min, max }: FieldRule) {
  const rangeMessage = `${capitalize(subject)} deve ser um número inteiro de ${min} a ${max}.`
  return z
    .number({ error: `Informe ${subject}.` })
    .int(rangeMessage)
    .min(min, rangeMessage)
    .max(max, rangeMessage)
}

export function requiredChoice<const T extends readonly [string, ...string[]]>(
  values: T,
  message: string,
) {
  return z.enum(values, { error: message })
}

export function requiredId(message: string) {
  return z.string({ error: message }).min(1, message).transform(Number)
}
