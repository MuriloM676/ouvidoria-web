import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useChamados } from '../../hooks/useChamados'
import { StatusBadge } from '../../components/StatusBadge'
import { useAuth } from '../../hooks/useAuth'
import { Status } from '../../services/api'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { api } from '../../services/api'
import { toast } from 'react-toastify'

const CATEGORIAS = [
  'Infraestrutura',
  'Saúde',
  'Educação',
  'Transporte',
  'Meio Ambiente',
  'Iluminação',
  'Outros',
]

const STATUS_OPTIONS: { value: Status | ''; label: string }[] = [
  { value: '', label: 'Todos os status' },
  { value: 'ABERTO', label: 'Aberto' },
  { value: 'EM_ANALISE', label: 'Em Análise' },
  { value: 'ENCAMINHADO', label: 'Encaminhado' },
  { value: 'EM_ATENDIMENTO', label: 'Em Atendimento' },
  { value: 'RESOLVIDO', label: 'Resolvido' },
  { value: 'INDEFERIDO', label: 'Indeferido' },
]

function isSlaVencendo(prazo: string): boolean {
  const diff = new Date(prazo).getTime() - Date.now()
  return diff > 0 && diff < 7 * 24 * 60 * 60 * 1000
}

function isSlaVencido(prazo: string, status: Status): boolean {
  return (
    new Date(prazo) < new Date() &&
    !['RESOLVIDO', 'INDEFERIDO'].includes(status)
  )
}

export default function Chamados() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { usuario } = useAuth()
  const [exportando, setExportando] = useState(false)

  const [filtros, setFiltros] = useState({
    status: (searchParams.get('status') as Status | '') || '',
    categoria: '',
    slaVencendo: searchParams.get('slaVencendo') === 'true',
    pagina: 1,
  })

  useEffect(() => {
    const status = searchParams.get('status') as Status | ''
    const slaVencendo = searchParams.get('slaVencendo') === 'true'
    setFiltros((prev) => ({ ...prev, status: status || '', slaVencendo, pagina: 1 }))
  }, [searchParams])

  const params: Record<string, string | number | boolean> = {
    pagina: filtros.pagina,
    limite: 20,
  }
  if (filtros.status) params.status = filtros.status
  if (filtros.categoria) params.categoria = filtros.categoria
  if (filtros.slaVencendo) params.slaVencendo = true

  const { data, isLoading } = useChamados(params)

  function setFiltro(key: string, value: string | boolean) {
    setFiltros((prev) => ({ ...prev, [key]: value, pagina: 1 }))
    setSearchParams({})
  }

  async function handleExportarCSV() {
    setExportando(true)
    try {
      const res = await api.get('/chamados/exportar-csv', {
        responseType: 'blob',
      })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `chamados-${new Date().toISOString().split('T')[0]}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Erro ao exportar CSV.')
    } finally {
      setExportando(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Chamados</h1>
          <p className="text-gray-500 text-sm mt-1">
            {data?.total ?? 0} chamado(s) encontrado(s)
          </p>
        </div>
        {usuario?.role === 'ADMIN' && (
          <button
            onClick={handleExportarCSV}
            disabled={exportando}
            className="btn-secondary"
          >
            {exportando ? 'Exportando...' : '⬇️ Exportar CSV'}
          </button>
        )}
      </div>

      {/* Filtros */}
      <div className="card py-4">
        <div className="flex flex-wrap gap-3">
          <select
            value={filtros.status}
            onChange={(e) => setFiltro('status', e.target.value)}
            className="input w-auto"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <select
            value={filtros.categoria}
            onChange={(e) => setFiltro('categoria', e.target.value)}
            className="input w-auto"
          >
            <option value="">Todas as categorias</option>
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={filtros.slaVencendo}
              onChange={(e) => setFiltro('slaVencendo', e.target.checked)}
              className="rounded"
            />
            ⚠️ Vencendo SLA
          </label>

          {(filtros.status || filtros.categoria || filtros.slaVencendo) && (
            <button
              onClick={() => {
                setFiltros({ status: '', categoria: '', slaVencendo: false, pagina: 1 })
                setSearchParams({})
              }}
              className="text-sm text-red-500 hover:text-red-700"
            >
              Limpar filtros ✕
            </button>
          )}
        </div>
      </div>

      {/* Tabela */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-400">Carregando...</div>
        ) : data?.data.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Nenhum chamado encontrado.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Protocolo</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Cidadão</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Categoria</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Prazo</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Setor</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data?.data.map((c) => {
                  const vencendo = isSlaVencendo(c.prazo)
                  const vencido = isSlaVencido(c.prazo, c.status)
                  return (
                    <tr
                      key={c.id}
                      className={`hover:bg-gray-50 transition-colors ${
                        vencido ? 'bg-red-50' : vencendo ? 'bg-yellow-50' : ''
                      }`}
                    >
                      <td className="px-4 py-3 font-mono font-medium text-primary-700 whitespace-nowrap">
                        {c.protocolo}
                      </td>
                      <td className="px-4 py-3 max-w-[140px]">
                        <p className="font-medium truncate">{c.cidadao.nome}</p>
                        <p className="text-gray-400 text-xs">{c.cidadao.email}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{c.categoria}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`text-xs ${
                            vencido
                              ? 'text-red-600 font-semibold'
                              : vencendo
                              ? 'text-yellow-600 font-semibold'
                              : 'text-gray-500'
                          }`}
                        >
                          {vencido && '⚠️ '}
                          {format(new Date(c.prazo), 'dd/MM/yyyy', { locale: ptBR })}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {c.setor?.nome || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/painel/chamados/${c.id}`}
                          className="text-primary-600 hover:text-primary-800 font-medium text-xs"
                        >
                          Ver detalhes →
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginação */}
        {data && data.totalPaginas > 1 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
            <span>
              Página {data.pagina} de {data.totalPaginas} ({data.total} itens)
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setFiltros((p) => ({ ...p, pagina: p.pagina - 1 }))}
                disabled={filtros.pagina === 1}
                className="btn-secondary px-3 py-1"
              >
                ← Anterior
              </button>
              <button
                onClick={() => setFiltros((p) => ({ ...p, pagina: p.pagina + 1 }))}
                disabled={filtros.pagina === data.totalPaginas}
                className="btn-secondary px-3 py-1"
              >
                Próxima →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
