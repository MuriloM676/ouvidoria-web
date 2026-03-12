import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

function SidebarLink({
  to,
  children,
  icon,
}: {
  to: string
  children: React.ReactNode
  icon: string
}) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
          isActive
            ? 'bg-primary-700 text-white'
            : 'text-gray-300 hover:bg-white/10 hover:text-white'
        }`
      }
    >
      <span>{icon}</span>
      {children}
    </NavLink>
  )
}

function PainelLayoutInner() {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/painel/login')
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-primary-900 flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-primary-700">
          <h1 className="text-white font-bold text-lg">Ouvidoria Digital</h1>
          <p className="text-primary-300 text-xs mt-0.5">Painel Interno</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <SidebarLink to="/painel/dashboard" icon="📊">
            Dashboard
          </SidebarLink>
          <SidebarLink to="/painel/chamados" icon="📋">
            Chamados
          </SidebarLink>

          {usuario?.role === 'ADMIN' && (
            <>
              <div className="pt-4 pb-1 px-4">
                <p className="text-primary-400 text-xs font-semibold uppercase tracking-wider">
                  Administração
                </p>
              </div>
              <SidebarLink to="/painel/admin/setores" icon="🏢">
                Setores
              </SidebarLink>
              <SidebarLink to="/painel/admin/usuarios" icon="👥">
                Usuários
              </SidebarLink>
              <SidebarLink to="/painel/admin/slas" icon="⏱️">
                SLAs
              </SidebarLink>
            </>
          )}
        </nav>

        {/* User info */}
        <div className="px-4 py-4 border-t border-primary-700">
          <div className="mb-2">
            <p className="text-white text-sm font-medium truncate">{usuario?.nome}</p>
            <p className="text-primary-300 text-xs truncate">{usuario?.role}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full text-left text-primary-300 hover:text-white text-xs py-1 transition-colors"
          >
            Sair →
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
          <div />
          <Link
            to="/"
            target="_blank"
            className="text-sm text-gray-500 hover:text-primary-700 transition-colors"
          >
            Ver Portal → 
          </Link>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default function PainelLayout() {
  return <PainelLayoutInner />
}
