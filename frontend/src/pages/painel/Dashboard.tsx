import { useMetricas } from '../../hooks/useChamados'
import { useAuth } from '../../hooks/useAuth'
import { StatusBadge } from '../../components/StatusBadge'
import { Status } from '../../services/api'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { useNavigate } from 'react-router-dom'

const STATUS_COLORS: Record<Status, string> = {
  ABERTO: '#3b82f6',
  EM_ANALISE: '#eab308',
  ENCAMINHADO: '#a855f7',
  EM_ATENDIMENTO: '#f97316',
  RESOLVIDO: '#22c55e',
  INDEFERIDO: '#ef4444',
}

const STATUS_LABELS: Record<Status, string> = {
  ABERTO: 'Aberto',
  EM_ANALISE: 'Em Análise',
  ENCAMINHADO: 'Encaminhado',
  EM_ATENDIMENTO: 'Em Atendimento',
  RESOLVIDO: 'Resolvido',
  INDEFERIDO: 'Indeferido',
}

export default function Dashboard() {
  const { usuario } = useAuth()
  const { data: metricas, isLoading } = useMetricas()
  const navigate = useNavigate()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        Carregando métricas...
      </div>
    )
  }

  const porStatusData = (metricas?.porStatus || []).map((s) => ({
    name: STATUS_LABELS[s.status as Status] || s.status,
    value: s.total,
    color: STATUS_COLORS[s.status as Status] || '#6b7280',
  }))

  const porCategoriaData = (metricas?.porCategoria || []).map((c) => ({
    name: c.categoria,
    total: c.total,
  }))

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">
          Bem-vindo, {usuario?.nome}. Aqui está o resumo dos chamados.
        </p>
      </div>

      {/* Cards de métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total de Chamados"
          value={metricas?.total ?? 0}
          color="blue"
          icon="📋"
          onClick={() => navigate('/painel/chamados')}
        />
        <MetricCard
          title="Abertos"
          value={metricas?.porStatus.find((s) => s.status === 'ABERTO')?.total ?? 0}
          color="blue"
          icon="🔵"
          onClick={() => navigate('/painel/chamados?status=ABERTO')}
        />
        <MetricCard
          title="Vencendo SLA"
          value={metricas?.vencendoSLA ?? 0}
          color="red"
          icon="⚠️"
          onClick={() => navigate('/painel/chamados?slaVencendo=true')}
        />
        <MetricCard
          title="Resolvidos"
          value={metricas?.porStatus.find((s) => s.status === 'RESOLVIDO')?.total ?? 0}
          color="green"
          icon="✅"
          onClick={() => navigate('/painel/chamados?status=RESOLVIDO')}
        />
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Por status */}
        <div className="card">
          <h3 className="font-semibold text-gray-700 mb-4">Chamados por Status</h3>
          {porStatusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={porStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {porStatusData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number, name: string) => [value, name]} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
              Nenhum dado disponível
            </div>
          )}
        </div>

        {/* Por categoria */}
        <div className="card">
          <h3 className="font-semibold text-gray-700 mb-4">Chamados por Categoria</h3>
          {porCategoriaData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={porCategoriaData} layout="vertical">
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="total" fill="#1d4ed8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
              Nenhum dado disponível
            </div>
          )}
        </div>
      </div>

      {/* Status completo */}
      {metricas && metricas.porStatus.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-700 mb-4">Distribuição de Status</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {metricas.porStatus.map((s) => (
              <button
                key={s.status}
                onClick={() => navigate(`/painel/chamados?status=${s.status}`)}
                className="text-center p-3 rounded-lg border border-gray-100 hover:border-primary-200 hover:bg-primary-50 transition-colors"
              >
                <StatusBadge status={s.status as Status} />
                <p className="text-2xl font-bold text-gray-800 mt-2">{s.total}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function MetricCard({
  title,
  value,
  color,
  icon,
  onClick,
}: {
  title: string
  value: number
  color: 'blue' | 'red' | 'green' | 'yellow'
  icon: string
  onClick?: () => void
}) {
  const colorMap = {
    blue: 'bg-blue-50 border-blue-100',
    red: 'bg-red-50 border-red-100',
    green: 'bg-green-50 border-green-100',
    yellow: 'bg-yellow-50 border-yellow-100',
  }

  return (
    <button
      onClick={onClick}
      className={`card border ${colorMap[color]} text-left hover:shadow-md transition-shadow`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-2xl">{icon}</span>
      </div>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-500 mt-1">{title}</p>
    </button>
  )
}
