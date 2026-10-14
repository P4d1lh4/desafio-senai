import { useClubs } from '../api/clubs'
import { PageHeader } from '../components/PageHeader'
import { Panel } from '../components/Panel'
import { MatchHistory } from './matches/MatchHistory'
import { PlayMatchForm } from './matches/PlayMatchForm'

export function MatchesPage() {
  const clubs = useClubs()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Partidas"
        description="Escolha o mandante e o visitante. O placar sai dos 6 duelos calculados pela API."
      />
      <Panel title="Nova partida">
        <PlayMatchForm clubs={clubs.data} />
      </Panel>
      <MatchHistory clubs={clubs.data} />
    </div>
  )
}
