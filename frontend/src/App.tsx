import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'

// Layouts
import PortalLayout from './components/layouts/PortalLayout'
import PainelLayout from './components/layouts/PainelLayout'

// Portal do Cidadão
import AbrirChamado from './pages/portal/AbrirChamado'
import AcompanharChamado from './pages/portal/AcompanharChamado'

// Painel Interno
import Login from './pages/painel/Login'
import Dashboard from './pages/painel/Dashboard'
import Chamados from './pages/painel/Chamados'
import ChamadoDetalhe from './pages/painel/ChamadoDetalhe'

// Admin
import AdminSetores from './pages/painel/admin/AdminSetores'
import AdminUsuarios from './pages/painel/admin/AdminUsuarios'
import AdminSLAs from './pages/painel/admin/AdminSLAs'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { usuario } = useAuth()
  return usuario ? <>{children}</> : <Navigate to="/painel/login" replace />
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { usuario } = useAuth()
  if (!usuario) return <Navigate to="/painel/login" replace />
  if (usuario.role !== 'ADMIN') return <Navigate to="/painel/dashboard" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      {/* Portal do Cidadão */}
      <Route element={<PortalLayout />}>
        <Route index element={<AbrirChamado />} />
        <Route path="acompanhar" element={<AcompanharChamado />} />
      </Route>

      {/* Painel Interno */}
      <Route path="painel/login" element={<Login />} />
      <Route
        path="painel"
        element={
          <PrivateRoute>
            <PainelLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="chamados" element={<Chamados />} />
        <Route path="chamados/:id" element={<ChamadoDetalhe />} />

        {/* Rotas de administração */}
        <Route
          path="admin/setores"
          element={
            <AdminRoute>
              <AdminSetores />
            </AdminRoute>
          }
        />
        <Route
          path="admin/usuarios"
          element={
            <AdminRoute>
              <AdminUsuarios />
            </AdminRoute>
          }
        />
        <Route
          path="admin/slas"
          element={
            <AdminRoute>
              <AdminSLAs />
            </AdminRoute>
          }
        />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
