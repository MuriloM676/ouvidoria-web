import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAcompanharChamado } from '../../hooks/useChamados'
import { StatusBadge } from '../../components/StatusBadge'
import { validarCPF } from '../../utils/cpf'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const schema = z.object({
  cpf: z.string().refine((v) => validarCPF(v), { message: 'CPF inválido.' }),
  protocolo: z.string().min(10, 'Protocolo inválido. Ex: OUV-2024-00001'),
})

type FormData = z.infer<typeof schema>

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export default function AcompanharChamado() {
  const [query, setQuery] = useState<{ cpf: string; protocolo: string } | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const { data: chamado, isLoading, error } = useAcompanharChamado(
    query?.cpf || '',
    query?.protocolo || '',
    !!query
  )

  function onSubmit(data: FormData) {
    setQuery({ cpf: data.cpf.replace(/\D/g, ''), protocolo: data.protocolo.toUpperCase() })
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Formulário de busca */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="bg-primary-700 px-8 py-6">
          <h2 className="text-2xl font-bold text-white">Acompanhar Chamado</h2>
          <p className="text-primary-200 mt-1 text-sm">
            Informe seu CPF e o número do protocolo para consultar o status.
          </p>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="p-8 space-y-4">
          <div>
            <label className="label">CPF</label>
            <input
              {...register('cpf')}
              className={`input ${errors.cpf ? 'input-error' : ''}`}
              placeholder="000.000.000-00"
              maxLength={14}
            />
            {errors.cpf && <p className="error-msg">{errors.cpf.message}</p>}
          </div>
          <div>
            <label className="label">Número do Protocolo</label>
            <input
              {...register('protocolo')}
              className={`input ${errors.protocolo ? 'input-error' : ''}`}
              placeholder="OUV-2024-00001"
              style={{ textTransform: 'uppercase' }}
            />
            {errors.protocolo && <p className="error-msg">{errors.protocolo.message}</p>}
          </div>
          <button type="submit" className="btn-primary w-full py-2.5">
            🔍 Consultar Chamado
          </button>
        </form>
      </div>

      {/* Resultado */}
      {isLoading && (
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center text-gray-500">
          Buscando chamado...
        </div>
      )}

      {error && (
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
          <p className="text-red-600 font-medium">
            Chamado não encontrado. Verifique o CPF e o protocolo informados.
          </p>
        </div>
      )}

      {chamado && (
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          {/* Cabeçalho */}
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-gray-500">Protocolo</p>
                <p className="text-xl font-bold text-primary-800">{chamado.protocolo}</p>
              </div>
              <StatusBadge status={chamado.status} />
            </div>
          </div>

          {/* Informações */}
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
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
                  <p className="text-gray-500">Setor responsável</p>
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
              <p className="text-gray-800 bg-gray-50 rounded-lg p-4 text-sm leading-relaxed">
                {chamado.descricao}
              </p>
            </div>

            {/* Anexos */}
            {chamado.anexos?.length > 0 && (
              <div>
                <p className="text-gray-500 text-sm mb-2">Anexos</p>
                <div className="space-y-2">
                  {chamado.anexos.map((a) => (
                    <a
                      key={a.id}
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm transition-colors"
                    >
                      <span>📎</span>
                      <span className="flex-1 truncate">{a.nome}</span>
                      <span className="text-gray-400">{formatBytes(a.tamanho)}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Histórico */}
          <div className="p-6 border-t border-gray-100">
            <h3 className="font-semibold text-gray-700 mb-4">Histórico de Atualizações</h3>
            <div className="relative">
              <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200" />
              <div className="space-y-6">
                {chamado.historico.map((h) => (
                  <div key={h.id} className="relative flex gap-4 pl-10">
                    <div className="absolute left-2.5 top-1 w-3 h-3 rounded-full border-2 border-primary-600 bg-white" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <StatusBadge status={h.status} />
                        <span className="text-xs text-gray-400">
                          {format(new Date(h.createdAt), "dd/MM/yyyy 'às' HH:mm", {
                            locale: ptBR,
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{h.descricao}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
