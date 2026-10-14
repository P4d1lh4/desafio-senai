import { createContext, useContext } from 'react'

interface FieldControl {
  id: string
  describedBy: string | undefined
  invalid: boolean
}

export const FieldContext = createContext<FieldControl | null>(null)

export function useFieldControl(): FieldControl | null {
  return useContext(FieldContext)
}
