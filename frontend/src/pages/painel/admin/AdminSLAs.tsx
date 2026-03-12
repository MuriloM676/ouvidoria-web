import { useState } from 'react'
import { toast } from 'react-toastify'
import { useSLAs, useAtualizarSLA } from '../../../hooks/useAdmin'

export default function AdminSLAs() {
  const { data: slas, isLoading } = useSLAs()
  const atualizar = useAtualizarSLA()
  const [editando, setEditando] = useState<Record<string, number>>({})

  function handleChange(id: string, value: number) {
    setEditando((prev) => ({ ...prev, [id]: value }))
  }

  async function handleSalvar(id: string, categoria: string) {
    const prazoDias = editando[id]
    if (!prazoDias || prazoDias < 1) {
      toast.error('Prazo inválido.')
      return
    }
    try {
      await atualizar.mutateAsync({ id, prazoDias })
      toast.success(`SLA de "${categoria}" atualizado para ${prazoDias} dias.`)
      setEditando((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao atualizar SLA.')
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Configuração de SLAs</h1>
        <p className="text-gray-500 text-sm mt-1">
          Defina o prazo de atendimento (em dias corridos) para cada categoria de chamado.
        </p>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <p className="text-sm font-semibold text-gray-600">
            SLA Padrão: 30 dias corridos por categoria
          </p>
        </div>
        {isLoading ? (
          <div className="p-6 text-center text-gray-400">Carregando...</div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {slas?.map((sla) => {
              const valorAtual = editando[sla.id] ?? sla.prazoDias
              const modificado = editando[sla.id] !== undefined
              return (
                <li key={sla.id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50">
                  <div>
                    <p className="font-medium text-sm">{sla.categoria}</p>
                    <p className="text-xs text-gray-400">
                      Prazo atual: {sla.prazoDias} dia(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={valorAtual}
                        onChange={(e) => handleChange(sla.id, parseInt(e.target.value))}
                        className="input w-20 text-center"
                      />
                      <span className="text-sm text-gray-500">dias</span>
                    </div>
                    {modificado && (
                      <button
                        onClick={() => handleSalvar(sla.id, sla.categoria)}
                        disabled={atualizar.isPending}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        Salvar
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-700">
        <strong>ℹ️ Observação:</strong> O prazo é calculado a partir da data de abertura do chamado.
        Chamados com prazo vencendo em menos de 7 dias são sinalizados no dashboard e na listagem.
      </div>
    </div>
  )
}
