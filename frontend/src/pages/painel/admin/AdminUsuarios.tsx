import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'react-toastify'
import {
  useUsuarios,
  useCriarUsuario,
  useAtualizarUsuario,
  useExcluirUsuario,
} from '../../../hooks/useAdmin'
import { useSetores } from '../../../hooks/useAdmin'
import { Usuario } from '../../../services/api'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const criarSchema = z.object({
  nome: z.string().min(2, 'Nome muito curto.'),
  email: z.string().email('Email inválido.'),
  senha: z.string().min(8, 'Mín. 8 caracteres.'),
  role: z.enum(['ADMIN', 'SERVIDOR']),
  setorId: z.string().uuid().nullable().optional(),
})

const editarSchema = z.object({
  nome: z.string().min(2).optional(),
  email: z.string().email().optional(),
  senha: z.string().min(8).optional().or(z.literal('')),
  role: z.enum(['ADMIN', 'SERVIDOR']).optional(),
  setorId: z.string().uuid().nullable().optional(),
})

type CriarForm = z.infer<typeof criarSchema>
type EditarForm = z.infer<typeof editarSchema>

const ROLE_LABEL = { ADMIN: 'Administrador', SERVIDOR: 'Servidor' }

export default function AdminUsuarios() {
  const { data: usuarios, isLoading } = useUsuarios()
  const { data: setores } = useSetores()
  const criar = useCriarUsuario()
  const atualizar = useAtualizarUsuario()
  const excluir = useExcluirUsuario()
  const [editando, setEditando] = useState<Usuario | null>(null)

  const criarForm = useForm<CriarForm>({
    resolver: zodResolver(criarSchema),
    defaultValues: { role: 'SERVIDOR' },
  })

  const editarForm = useForm<EditarForm>({
    resolver: zodResolver(editarSchema),
  })

  function iniciarEdicao(usuario: Usuario) {
    setEditando(usuario)
    editarForm.setValue('nome', usuario.nome)
    editarForm.setValue('email', usuario.email)
    editarForm.setValue('role', usuario.role)
    editarForm.setValue('setorId', usuario.setor?.id || null)
    editarForm.setValue('senha', '')
  }

  function cancelar() {
    setEditando(null)
    editarForm.reset()
  }

  async function onCriar(data: CriarForm) {
    try {
      await criar.mutateAsync(data)
      toast.success('Usuário criado!')
      criarForm.reset({ role: 'SERVIDOR' })
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao criar usuário.')
    }
  }

  async function onEditar(data: EditarForm) {
    if (!editando) return
    const payload: any = { id: editando.id, ...data }
    if (!payload.senha) delete payload.senha
    try {
      await atualizar.mutateAsync(payload)
      toast.success('Usuário atualizado!')
      cancelar()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao atualizar usuário.')
    }
  }

  async function handleExcluir(id: string, nome: string) {
    if (!confirm(`Deseja excluir o usuário "${nome}"?`)) return
    try {
      await excluir.mutateAsync(id)
      toast.success('Usuário excluído.')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao excluir.')
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <h1 className="text-2xl font-bold text-gray-900">Gerenciar Usuários</h1>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Formulário */}
        <div className="lg:col-span-2 card self-start">
          <h3 className="font-semibold text-gray-700 mb-4">
            {editando ? `Editando: ${editando.nome}` : 'Novo Usuário'}
          </h3>

          {editando ? (
            <form onSubmit={editarForm.handleSubmit(onEditar)} className="space-y-4">
              <div>
                <label className="label">Nome</label>
                <input {...editarForm.register('nome')} className="input" />
              </div>
              <div>
                <label className="label">Email</label>
                <input {...editarForm.register('email')} type="email" className="input" />
              </div>
              <div>
                <label className="label">Nova senha (deixe em branco para manter)</label>
                <input {...editarForm.register('senha')} type="password" className="input" placeholder="••••••••" />
              </div>
              <div>
                <label className="label">Perfil</label>
                <select {...editarForm.register('role')} className="input">
                  <option value="SERVIDOR">Servidor</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </div>
              <div>
                <label className="label">Setor</label>
                <select {...editarForm.register('setorId')} className="input">
                  <option value="">Nenhum</option>
                  {setores?.map((s) => (
                    <option key={s.id} value={s.id}>{s.nome}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={atualizar.isPending} className="btn-primary flex-1">
                  Salvar
                </button>
                <button type="button" onClick={cancelar} className="btn-secondary">
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={criarForm.handleSubmit(onCriar)} className="space-y-4">
              <div>
                <label className="label">Nome *</label>
                <input {...criarForm.register('nome')} className={`input ${criarForm.formState.errors.nome ? 'input-error' : ''}`} placeholder="Maria da Silva" />
                {criarForm.formState.errors.nome && <p className="error-msg">{criarForm.formState.errors.nome.message}</p>}
              </div>
              <div>
                <label className="label">Email *</label>
                <input {...criarForm.register('email')} type="email" className={`input ${criarForm.formState.errors.email ? 'input-error' : ''}`} placeholder="maria@prefeitura.gov.br" />
                {criarForm.formState.errors.email && <p className="error-msg">{criarForm.formState.errors.email.message}</p>}
              </div>
              <div>
                <label className="label">Senha *</label>
                <input {...criarForm.register('senha')} type="password" className={`input ${criarForm.formState.errors.senha ? 'input-error' : ''}`} placeholder="Mín. 8 caracteres" />
                {criarForm.formState.errors.senha && <p className="error-msg">{criarForm.formState.errors.senha.message}</p>}
              </div>
              <div>
                <label className="label">Perfil *</label>
                <select {...criarForm.register('role')} className="input">
                  <option value="SERVIDOR">Servidor</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </div>
              <div>
                <label className="label">Setor</label>
                <select {...criarForm.register('setorId')} className="input">
                  <option value="">Nenhum</option>
                  {setores?.map((s) => (
                    <option key={s.id} value={s.id}>{s.nome}</option>
                  ))}
                </select>
              </div>
              <button type="submit" disabled={criar.isPending} className="btn-primary w-full">
                {criar.isPending ? 'Criando...' : 'Criar Usuário'}
              </button>
            </form>
          )}
        </div>

        {/* Lista */}
        <div className="lg:col-span-3 card p-0 overflow-hidden self-start">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-700">
              Usuários ({usuarios?.length ?? 0})
            </h3>
          </div>
          {isLoading ? (
            <div className="p-6 text-center text-gray-400">Carregando...</div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {usuarios?.map((u) => (
                <li key={u.id} className="px-4 py-3 hover:bg-gray-50 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{u.nome}</p>
                    <p className="text-xs text-gray-400 truncate">{u.email}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        u.role === 'ADMIN'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {ROLE_LABEL[u.role]}
                      </span>
                      {u.setor && (
                        <span className="text-xs text-gray-400">{u.setor.nome}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => iniciarEdicao(u)} className="text-xs text-primary-600 hover:text-primary-800">
                      Editar
                    </button>
                    <button onClick={() => handleExcluir(u.id, u.nome)} className="text-xs text-red-500 hover:text-red-700">
                      Excluir
                    </button>
                  </div>
                </li>
              ))}
              {usuarios?.length === 0 && (
                <li className="p-6 text-center text-gray-400 text-sm">Nenhum usuário cadastrado.</li>
              )}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
