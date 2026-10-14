import { type Club, CONDITIONS, POSITIONS } from '../api/types'
import { formatMoney } from '../format'
import { CONDITION_LABELS, POSITION_LABELS } from '../labels'

interface ClubOptionsProps {
  clubs: readonly Club[] | undefined
  placeholder: string
  withCash?: boolean
}

export function ClubOptions({
  clubs,
  placeholder,
  withCash = false,
}: ClubOptionsProps) {
  return (
    <>
      <option value="">{placeholder}</option>
      {clubs?.map((club) => (
        <option key={club.id} value={club.id}>
          {club.acronym} · {club.name}
          {withCash && ` (caixa ${formatMoney(club.cash)})`}
        </option>
      ))}
    </>
  )
}

export function PositionOptions({ placeholder }: { placeholder: string }) {
  return (
    <>
      <option value="">{placeholder}</option>
      {POSITIONS.map((position) => (
        <option key={position} value={position}>
          {position} · {POSITION_LABELS[position]}
        </option>
      ))}
    </>
  )
}

export function ConditionOptions({ placeholder }: { placeholder?: string }) {
  return (
    <>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {CONDITIONS.map((condition) => (
        <option key={condition} value={condition}>
          {CONDITION_LABELS[condition]}
        </option>
      ))}
    </>
  )
}
