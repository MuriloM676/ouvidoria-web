import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'react-toastify'
import { useSetores, useCriarSetor, useAtualizarSetor, useExcluirSetor } from '../../../hooks/useAdmin'
import { Setor } from '../../../services/api'

const schema = z.object({
  nome: z.string().min(2, 'Nome muito curto.'),
  email: z.string().email('Email inválido.'),
})

type FormData = z.infer<typeof schema>

export default function AdminSetores() {
  const { data: setores, isLoading } = useSetores()
  const criar = useCriarSetor()
  const atualizar = useAtualizarSetor()
  const excluir = useExcluirSetor()
  const [editando, setEditando] = useState<Setor | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  function iniciarEdicao(setor: Setor) {
    setEditando(setor)
    setValue('nome', setor.nome)
    setValue('email', setor.email)
  }

  function cancelar() {
    setEditando(null)
    reset()
  }

  async function onSubmit(data: FormData) {
    try {
      if (editando) {
        await atualizar.mutateAsync({ id: editando.id, ...data })
        toast.success('Setor atualizado!')
      } else {
        await criar.mutateAsync(data)
        toast.success('Setor criado!')
      }
      cancelar()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao salvar setor.')
    }
  }

  async function handleExcluir(id: string, nome: string) {
    if (!confirm(`Deseja excluir o setor "${nome}"?`)) return
    try {
      await excluir.mutateAsync(id)
      toast.success('Setor excluído.')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao excluir setor.')
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900">Gerenciar Setores</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Formulário */}
        <div className="card">
          <h3 className="font-semibold text-gray-700 mb-4">
            {editando ? `Editando: ${editando.nome}` : 'Novo Setor'}
          </h3>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">Nome do Setor *</label>
              <input {...register('nome')} className={`input ${errors.nome ? 'input-error' : ''}`} placeholder="Ex: Infraestrutura" />
              {errors.nome && <p className="error-msg">{errors.nome.message}</p>}
            </div>
            <div>
              <label className="label">Email do Setor *</label>
              <input {...register('email')} type="email" className={`input ${errors.email ? 'input-error' : ''}`} placeholder="setor@prefeitura.gov.br" />
              {errors.email && <p className="error-msg">{errors.email.message}</p>}
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={criar.isPending || atualizar.isPending} className="btn-primary flex-1">
                {editando ? 'Atualizar' : 'Criar Setor'}
              </button>
              {editando && (
                <button type="button" onClick={cancelar} className="btn-secondary">
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Lista */}
        <div className="card p-0 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-700">Setores cadastrados</h3>
          </div>
          {isLoading ? (
            <div className="p-6 text-center text-gray-400">Carregando...</div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {setores?.map((s: any) => (
                <li key={s.id} className="flex items-center justify-between px-4 py-3 hover:bg-gray-50">
                  <div>
                    <p className="font-medium text-sm">{s.nome}</p>
                    <p className="text-xs text-gray-400">{s.email}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {s._count.usuarios} usuário(s) · {s._count.chamados} chamado(s)
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => iniciarEdicao(s)} className="text-xs text-primary-600 hover:text-primary-800">
                      Editar
                    </button>
                    <button onClick={() => handleExcluir(s.id, s.nome)} className="text-xs text-red-500 hover:text-red-700">
                      Excluir
                    </button>
                  </div>
                </li>
              ))}
              {setores?.length === 0 && (
                <li className="p-6 text-center text-gray-400 text-sm">Nenhum setor cadastrado.</li>
              )}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
