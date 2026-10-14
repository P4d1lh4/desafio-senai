import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <>
      <h1>Página não encontrada</h1>
      <p className="mt-2 text-slate-600">
        O endereço acessado não existe no Passe.
      </p>
      <Link
        to="/"
        className="mt-4 inline-block font-medium text-brand-600 hover:underline"
      >
        Voltar para o início
      </Link>
    </>
  )
}
