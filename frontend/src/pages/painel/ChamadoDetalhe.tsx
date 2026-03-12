import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'react-toastify'
import { useChamadoDetalhe, useAtualizarStatus, useEncaminhar } from '../../hooks/useChamados'
import { useSetores } from '../../hooks/useAdmin'
import { StatusBadge } from '../../components/StatusBadge'
import { useAuth } from '../../hooks/useAuth'
import { Status } from '../../services/api'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const STATUS_OPTIONS: { value: Status; label: string }[] = [
  { value: 'ABERTO', label: 'Aberto' },
  { value: 'EM_ANALISE', label: 'Em Análise' },
  { value: 'ENCAMINHADO', label: 'Encaminhado' },
  { value: 'EM_ATENDIMENTO', label: 'Em Atendimento' },
  { value: 'RESOLVIDO', label: 'Resolvido' },
  { value: 'INDEFERIDO', label: 'Indeferido' },
]

const statusSchema = z.object({
  status: z.enum([
    'ABERTO',
    'EM_ANALISE',
    'ENCAMINHADO',
    'EM_ATENDIMENTO',
    'RESOLVIDO',
    'INDEFERIDO',
  ]),
  descricao: z.string().min(5, 'Descrição muito curta.'),
  publica: z.boolean(),
})

const encaminharSchema = z.object({
  setorId: z.string().uuid('Selecione um setor.'),
  descricao: z.string().optional(),
})

type StatusForm = z.infer<typeof statusSchema>
type EncaminharForm = z.infer<typeof encaminharSchema>

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export default function ChamadoDetalhe() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { usuario } = useAuth()
  const [tab, setTab] = useState<'status' | 'encaminhar'>('status')

  const { data: chamado, isLoading, error } = useChamadoDetalhe(id!)
  const { data: setores } = useSetores()
  const atualizarStatus = useAtualizarStatus(id!)
  const encaminhar = useEncaminhar(id!)

  const statusForm = useForm<StatusForm>({
    resolver: zodResolver(statusSchema),
    defaultValues: { publica: true },
  })

  const encaminharForm = useForm<EncaminharForm>({
    resolver: zodResolver(encaminharSchema),
  })

  async function onAtualizarStatus(data: StatusForm) {
    try {
      await atualizarStatus.mutateAsync(data)
      toast.success('Status atualizado com sucesso!')
      statusForm.reset({ publica: true, descricao: '', status: data.status })
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao atualizar status.')
    }
  }

  async function onEncaminhar(data: EncaminharForm) {
    try {
      await encaminhar.mutateAsync(data)
      toast.success('Chamado encaminhado com sucesso!')
      encaminharForm.reset()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao encaminhar.')
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        Carregando chamado...
      </div>
    )
  }

  if (error || !chamado) {
    return (
      <div className="card text-center py-12">
        <p className="text-red-600 font-medium">Chamado não encontrado.</p>
        <button onClick={() => navigate(-1)} className="btn-secondary mt-4">
          ← Voltar
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Navegação */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="btn-secondary">
          ← Voltar
        </button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">{chamado.protocolo}</h1>
          <div className="flex items-center gap-2 mt-0.5">
            <StatusBadge status={chamado.status} />
            <span className="text-sm text-gray-500">{chamado.categoria}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna principal */}
        <div className="lg:col-span-2 space-y-6">
          {/* Dados do cidadão */}
          <div className="card">
            <h3 className="font-semibold text-gray-700 mb-4">Dados do Cidadão</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-gray-500">Nome</p>
                <p className="font-medium">{chamado.cidadao.nome}</p>
              </div>
              <div>
                <p className="text-gray-500">CPF</p>
                <p className="font-medium font-mono">{chamado.cidadao.cpf}</p>
              </div>
              <div>
                <p className="text-gray-500">Email</p>
                <p className="font-medium">{chamado.cidadao.email}</p>
              </div>
              {chamado.cidadao.telefone && (
                <div>
                  <p className="text-gray-500">Telefone</p>
                  <p className="font-medium">{chamado.cidadao.telefone}</p>
                </div>
              )}
            </div>
          </div>

          {/* Detalhes */}
          <div className="card">
            <h3 className="font-semibold text-gray-700 mb-4">Detalhes da Manifestação</h3>
            <div className="grid grid-cols-2 gap-3 text-sm mb-4">
              <div>
                <p className="text-gray-500">Categoria</p>
                <p className="font-medium">{chamado.categoria}</p>
              </div>
              {chamado.subcategoria && (
                <div>
                  <p className="text-gray-500">Subcategoria</p>
                  <p className="font-medium">{chamado.subcategoria}</p>
                </div>
              )}
              <div>
                <p className="text-gray-500">Aberto em</p>
                <p className="font-medium">
                  {format(new Date(chamado.createdAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Prazo</p>
                <p className="font-medium">
                  {format(new Date(chamado.prazo), 'dd/MM/yyyy', { locale: ptBR })}
                </p>
              </div>
              {chamado.setor && (
                <div>
                  <p className="text-gray-500">Setor</p>
                  <p className="font-medium">{chamado.setor.nome}</p>
                </div>
              )}
              {chamado.endereco && (
                <div className="col-span-2">
                  <p className="text-gray-500">Endereço</p>
                  <p className="font-medium">{chamado.endereco}</p>
                </div>
              )}
            </div>
            <div>
              <p className="text-gray-500 text-sm mb-1">Descrição</p>
              <p className="bg-gray-50 rounded-lg p-4 text-sm text-gray-800 leading-relaxed">
                {chamado.descricao}
              </p>
            </div>
          </div>

          {/* Anexos */}
          {chamado.anexos?.length > 0 && (
            <div className="card">
              <h3 className="font-semibold text-gray-700 mb-4">Anexos</h3>
              <div className="space-y-2">
                {chamado.anexos.map((a) => (
                  <a
                    key={a.id}
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm"
                  >
                    <span>📎</span>
                    <span className="flex-1 truncate">{a.nome}</span>
                    <span className="text-gray-400">{formatBytes(a.tamanho)}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Histórico */}
          <div className="card">
            <h3 className="font-semibold text-gray-700 mb-4">Histórico Completo</h3>
            <div className="relative">
              <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200" />
              <div className="space-y-6">
                {chamado.historico.map((h) => (
                  <div key={h.id} className="relative flex gap-4 pl-10">
                    <div className="absolute left-2.5 top-1 w-3 h-3 rounded-full border-2 border-primary-600 bg-white" />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <StatusBadge status={h.status} />
                        {!h.publica && (
                          <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
                            🔒 Nota interna
                          </span>
                        )}
                        <span className="text-xs text-gray-400">
                          {format(new Date(h.createdAt), "dd/MM/yyyy 'às' HH:mm", {
                            locale: ptBR,
                          })}
                        </span>
                        {h.autor && (
                          <span className="text-xs text-gray-400">por {h.autor.nome}</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-700">{h.descricao}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Painel de ações */}
        <div className="space-y-4">
          {/* Tabs */}
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setTab('status')}
              className={`flex-1 py-2 text-sm font-medium border-b-2 transition-colors ${
                tab === 'status'
                  ? 'border-primary-600 text-primary-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Responder
            </button>
            <button
              onClick={() => setTab('encaminhar')}
              className={`flex-1 py-2 text-sm font-medium border-b-2 transition-colors ${
                tab === 'encaminhar'
                  ? 'border-primary-600 text-primary-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Encaminhar
            </button>
          </div>

          {/* Atualizar status */}
          {tab === 'status' && (
            <form
              onSubmit={statusForm.handleSubmit(onAtualizarStatus)}
              className="card space-y-4"
            >
              <div>
                <label className="label">Novo Status</label>
                <select
                  {...statusForm.register('status')}
                  className={`input ${statusForm.formState.errors.status ? 'input-error' : ''}`}
                  defaultValue={chamado.status}
                >
                  {STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Mensagem / Resposta</label>
                <textarea
                  {...statusForm.register('descricao')}
                  rows={4}
                  className={`input resize-none ${
                    statusForm.formState.errors.descricao ? 'input-error' : ''
                  }`}
                  placeholder="Descreva a atualização ou resposta ao cidadão..."
                />
                {statusForm.formState.errors.descricao && (
                  <p className="error-msg">{statusForm.formState.errors.descricao.message}</p>
                )}
              </div>
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    {...statusForm.register('publica')}
                    className="rounded"
                    defaultChecked
                  />
                  <span className="text-sm text-gray-700">Visível ao cidadão</span>
                </label>
                <p className="text-xs text-gray-400 mt-1">
                  Desmarque para adicionar nota interna (não enviada ao cidadão).
                </p>
              </div>
              <button
                type="submit"
                disabled={atualizarStatus.isPending}
                className="btn-primary w-full"
              >
                {atualizarStatus.isPending ? 'Salvando...' : 'Salvar Atualização'}
              </button>
            </form>
          )}

          {/* Encaminhar para setor */}
          {tab === 'encaminhar' && (
            <form
              onSubmit={encaminharForm.handleSubmit(onEncaminhar)}
              className="card space-y-4"
            >
              <div>
                <label className="label">Setor</label>
                <select
                  {...encaminharForm.register('setorId')}
                  className={`input ${encaminharForm.formState.errors.setorId ? 'input-error' : ''}`}
                >
                  <option value="">Selecione o setor...</option>
                  {setores?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome}
                    </option>
                  ))}
                </select>
                {encaminharForm.formState.errors.setorId && (
                  <p className="error-msg">
                    {encaminharForm.formState.errors.setorId.message}
                  </p>
                )}
              </div>
              <div>
                <label className="label">Observação (opcional)</label>
                <textarea
                  {...encaminharForm.register('descricao')}
                  rows={3}
                  className="input resize-none"
                  placeholder="Motivo do encaminhamento..."
                />
              </div>
              <button
                type="submit"
                disabled={encaminhar.isPending}
                className="btn-primary w-full"
              >
                {encaminhar.isPending ? 'Encaminhando...' : 'Encaminhar Chamado'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
