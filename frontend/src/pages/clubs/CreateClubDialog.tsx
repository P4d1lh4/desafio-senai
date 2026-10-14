import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useCreateClub } from '../../api/clubs'
import type { ClubCreateInput } from '../../api/types'
import { FormDialog } from '../../components/FormDialog'
import { FormField, TextInput } from '../../components/FormField'
import { SuccessDialog } from '../../components/SuccessDialog'
import { formatMoney } from '../../format'
import { requiredText } from '../../validation'

const ACRONYM_PATTERN = /^\p{L}{3}$/u

const createClubSchema = z.object({
  name: requiredText({ subject: 'o nome do clube', min: 3, max: 60 }),
  acronym: z
    .string({ error: 'Informe a sigla.' })
    .transform((text) => text.trim().toUpperCase())
    .superRefine((text, context) => {
      if (text === '') {
        context.addIssue({ code: 'custom', message: 'Informe a sigla.' })
      } else if (!ACRONYM_PATTERN.test(text)) {
        context.addIssue({
          code: 'custom',
          message: 'A sigla deve ter 3 letras.',
        })
      }
    }),
})

export function CreateClubDialog({ onClose }: { onClose: () => void }) {
  const createClub = useCreateClub()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof createClubSchema>, unknown, ClubCreateInput>({
    resolver: zodResolver(createClubSchema),
  })

  if (createClub.data) {
    const club = createClub.data
    return (
      <SuccessDialog
        title="Novo clube"
        message={`${club.name} entrou na liga.`}
        details={[
          { label: 'Sigla', value: club.acronym },
          { label: 'Caixa', value: formatMoney(club.cash) },
          { label: 'Valor do elenco', value: formatMoney(club.squad_value) },
          { label: 'Patrimônio', value: formatMoney(club.net_worth) },
        ]}
        onClose={onClose}
      />
    )
  }

  return (
    <FormDialog
      title="Novo clube"
      submitLabel="Criar clube"
      pending={createClub.isPending}
      error={createClub.error}
      onSubmit={handleSubmit(createClub.submit)}
      onClose={onClose}
    >
      <FormField
        label="Nome do clube"
        error={errors.name?.message}
        hint="3 a 60 caracteres"
      >
        <TextInput autoComplete="off" {...register('name')} />
      </FormField>
      <FormField
        label="Sigla"
        error={errors.acronym?.message}
        hint="3 letras que aparecem no nome, nessa ordem, começando pela primeira."
      >
        <TextInput
          autoComplete="off"
          maxLength={3}
          className="w-28 uppercase"
          {...register('acronym')}
        />
      </FormField>
    </FormDialog>
  )
}
