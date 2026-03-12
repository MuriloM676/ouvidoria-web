import { Outlet, Link, useLocation } from 'react-router-dom'

export default function PortalLayout() {
  const location = useLocation()
  const isAcompanhar = location.pathname === '/acompanhar'

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-800 to-primary-900">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-700 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-lg">O</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-primary-800 leading-tight">
                Ouvidoria Digital
              </h1>
              <p className="text-xs text-gray-500">Prefeitura Municipal</p>
            </div>
          </div>

          <nav className="flex gap-2">
            <Link
              to="/"
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                !isAcompanhar
                  ? 'bg-primary-700 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Abrir Chamado
            </Link>
            <Link
              to="/acompanhar"
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                isAcompanhar
                  ? 'bg-primary-700 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Acompanhar
            </Link>
            <Link
              to="/painel/login"
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
            >
              Área Interna
            </Link>
          </nav>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-4 py-10">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-primary-700/30 mt-auto py-6 text-center text-primary-200 text-sm">
        © {new Date().getFullYear()} Prefeitura Municipal — Ouvidoria Digital
      </footer>
    </div>
  )
}
