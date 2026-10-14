import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './components/AppLayout'
import { ClubPage } from './pages/ClubPage'
import { ClubsPage } from './pages/ClubsPage'
import { MatchesPage } from './pages/MatchesPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PlayersPage } from './pages/PlayersPage'
import { StandingsPage } from './pages/StandingsPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/jogadores" replace />} />
        <Route path="jogadores" element={<PlayersPage />} />
        <Route path="clubes" element={<ClubsPage />} />
        <Route path="clubes/:clubId" element={<ClubPage />} />
        <Route path="partidas" element={<MatchesPage />} />
        <Route path="classificacao" element={<StandingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
