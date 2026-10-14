import { Link, useParams, useSearchParams } from 'react-router'
import { useClub } from '../api/clubs'
import { cx } from '../classNames'
import { Alert } from '../components/Alert'
import { DetailList } from '../components/DetailList'
import { PageHeader } from '../components/PageHeader'
import { Panel } from '../components/Panel'
import { formatMoney } from '../format'
import { HistoryTab } from './club/HistoryTab'
import { LineupTab } from './club/LineupTab'
import { SquadTab } from './club/SquadTab'

const TABS = [
  { id: 'elenco', label: 'Elenco', Content: SquadTab },
  { id: 'historico', label: 'Histórico', Content: HistoryTab },
  { id: 'escalacao', label: 'Escalação', Content: LineupTab },
] as const

type TabId = (typeof TABS)[number]['id']

const CLUB_ID_PATTERN = /^[1-9]\d*$/

function BackToClubs() {
  return (
    <Link
      to="/clubes"
      className="text-sm font-medium text-brand-700 hover:underline"
    >
      Voltar para clubes
    </Link>
  )
}

function ClubTabs({ clubId }: { clubId: number }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const active =
    TABS.find((tab) => tab.id === searchParams.get('aba')) ?? TABS[0]

  function select(tabId: TabId) {
    setSearchParams({ aba: tabId }, { replace: true })
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Seções do clube"
        className="flex gap-1 overflow-x-auto border-b border-slate-200"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`aba-${tab.id}`}
            aria-selected={tab.id === active.id}
            aria-controls={`painel-${tab.id}`}
            onClick={() => select(tab.id)}
            className={cx(
              '-mb-px border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-brand-600',
              tab.id === active.id
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-600 hover:text-slate-900',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`painel-${active.id}`}
        aria-labelledby={`aba-${active.id}`}
      >
        <active.Content clubId={clubId} />
      </div>
    </div>
  )
}

function ClubDetails({ clubId }: { clubId: number }) {
  const club = useClub(clubId)

  if (club.error) {
    return (
      <div className="space-y-4">
        <PageHeader title="Clube" actions={<BackToClubs />} />
        <Alert tone="error" title="Não foi possível abrir o clube.">
          {club.error.message}
        </Alert>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={club.data?.name ?? 'Carregando clube...'}
        description={club.data && `Sigla ${club.data.acronym}`}
        actions={<BackToClubs />}
      />
      {club.data && (
        <Panel>
          <DetailList
            size="lg"
            items={[
              { label: 'Caixa', value: formatMoney(club.data.cash) },
              {
                label: 'Valor do elenco',
                value: formatMoney(club.data.squad_value),
              },
              { label: 'Patrimônio', value: formatMoney(club.data.net_worth) },
            ]}
          />
        </Panel>
      )}
      <ClubTabs clubId={clubId} />
    </div>
  )
}

export function ClubPage() {
  const { clubId = '' } = useParams()

  if (!CLUB_ID_PATTERN.test(clubId)) {
    return (
      <div className="space-y-4">
        <PageHeader title="Clube não encontrado" actions={<BackToClubs />} />
        <p className="text-sm text-slate-600">
          O endereço não corresponde a um clube.
        </p>
      </div>
    )
  }

  return <ClubDetails clubId={Number(clubId)} />
}
