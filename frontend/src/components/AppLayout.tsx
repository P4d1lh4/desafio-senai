import { Link, NavLink, Outlet } from 'react-router'

const NAV_ITEMS = [
  { to: '/jogadores', label: 'Jogadores' },
  { to: '/clubes', label: 'Clubes' },
  { to: '/partidas', label: 'Partidas' },
  { to: '/classificacao', label: 'Classificação' },
]

function navLinkClassName({ isActive }: { isActive: boolean }) {
  const base =
    'block rounded-md px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors sm:px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600'
  return isActive
    ? `${base} bg-brand-50 text-brand-700`
    : `${base} text-slate-600 hover:bg-slate-100 hover:text-slate-900`
}

export function AppLayout() {
  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3">
          <Link
            to="/"
            className="flex items-center gap-2 text-xl font-bold tracking-tight"
          >
            <img src="/favicon.svg" alt="" className="size-8" />
            Passe
          </Link>
          <nav aria-label="Seções" className="max-w-full overflow-x-auto">
            <ul className="flex gap-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} className={navLinkClassName}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
        <Outlet />
      </main>
      <footer className="mx-auto max-w-7xl px-4 pb-8 text-xs text-slate-500">
        Datas e horas no horário de Brasília (UTC−3).
      </footer>
    </>
  )
}
