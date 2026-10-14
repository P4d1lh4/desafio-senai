import { FormField, SelectInput } from './FormField'

interface SortSelectProps<T extends string> {
  value: T
  options: readonly T[]
  labels: Record<T, string>
  onChange: (value: T) => void
}

export function SortSelect<T extends string>({
  value,
  options,
  labels,
  onChange,
}: SortSelectProps<T>) {
  function handleChange(selected: string) {
    const option = options.find((candidate) => candidate === selected)
    if (option) {
      onChange(option)
    }
  }

  return (
    <FormField label="Ordenar por" className="w-full sm:w-64">
      <SelectInput
        value={value}
        onChange={(event) => handleChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {labels[option]}
          </option>
        ))}
      </SelectInput>
    </FormField>
  )
}
