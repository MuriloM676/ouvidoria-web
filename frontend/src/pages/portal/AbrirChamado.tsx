import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'react-toastify'
import { useCriarChamado } from '../../hooks/useChamados'
import { validarCPF } from '../../utils/cpf'

const CATEGORIAS = [
  'Infraestrutura',
  'Saúde',
  'Educação',
  'Transporte',
  'Meio Ambiente',
  'Iluminação',
  'Outros',
]

const SUBCATEGORIAS: Record<string, string[]> = {
  Infraestrutura: ['Pavimentação', 'Calçadas', 'Bueiros', 'Pontes', 'Outros'],
  Saúde: ['UBS', 'UPA', 'Medicamentos', 'Atendimento', 'Outros'],
  Educação: ['Escola Municipal', 'EMEI', 'CRECHE', 'Transporte Escolar', 'Outros'],
  Transporte: ['Ônibus', 'Taxi', 'Ciclovia', 'Estacionamento', 'Outros'],
  'Meio Ambiente': ['Árvores', 'Lixo', 'Poluição', 'Animais', 'Outros'],
  Iluminação: ['Lâmpada queimada', 'Poste danificado', 'Bairro sem luz', 'Outros'],
  Outros: ['Outros'],
}

const schema = z.object({
  nome: z.string().min(2, 'Nome muito curto.'),
  cpf: z
    .string()
    .min(11, 'CPF inválido.')
    .refine((v) => validarCPF(v), { message: 'CPF inválido.' }),
  email: z.string().email('Email inválido.'),
  telefone: z.string().optional(),
  categoria: z.string().min(1, 'Selecione uma categoria.'),
  subcategoria: z.string().optional(),
  descricao: z.string().min(20, 'A descrição deve ter no mínimo 20 caracteres.'),
  endereco: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface Protocolo {
  protocolo: string
  prazo: string
}

export default function AbrirChamado() {
  const [files, setFiles] = useState<File[]>([])
  const [protocoloGerado, setProtocoloGerado] = useState<Protocolo | null>(null)
  const criar = useCriarChamado()

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const categoriaSelecionada = watch('categoria')

  async function onSubmit(data: FormData) {
    if (files.length > 3) {
      toast.error('Máximo 3 arquivos.')
      return
    }
    const oversize = files.find((f) => f.size > 5 * 1024 * 1024)
    if (oversize) {
      toast.error(`Arquivo "${oversize.name}" excede 5MB.`)
      return
    }

    const formData = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v) formData.append(k, v as string)
    })
    files.forEach((f) => formData.append('anexos', f))

    try {
      const result = await criar.mutateAsync(formData)
      setProtocoloGerado({ protocolo: result.protocolo, prazo: result.prazo })
      reset()
      setFiles([])
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao registrar chamado.')
    }
  }

  if (protocoloGerado) {
    return (
      <div className="max-w-lg mx-auto">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">✅</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Chamado Registrado!</h2>
          <p className="text-gray-500 mb-6">
            Seu chamado foi registrado. Guarde o número de protocolo para acompanhar.
          </p>
          <div className="bg-primary-50 rounded-xl p-6 mb-6">
            <p className="text-sm text-primary-600 mb-1">Número do Protocolo</p>
            <p className="text-3xl font-bold text-primary-800 tracking-wider">
              {protocoloGerado.protocolo}
            </p>
            <p className="text-sm text-gray-500 mt-3">
              Prazo de atendimento:{' '}
              {new Date(protocoloGerado.prazo).toLocaleDateString('pt-BR')}
            </p>
          </div>
          <p className="text-sm text-gray-500 mb-6">
            Um email de confirmação foi enviado para o endereço cadastrado.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => setProtocoloGerado(null)}
              className="btn-primary"
            >
              Abrir Novo Chamado
            </button>
            <a href="/acompanhar" className="btn-secondary">
              Acompanhar
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="bg-primary-700 px-8 py-6">
          <h2 className="text-2xl font-bold text-white">Abrir Chamado</h2>
          <p className="text-primary-200 mt-1 text-sm">
            Registre sua manifestação — reclamação, sugestão, denúncia ou elogio.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-8 space-y-6">
          {/* Dados do cidadão */}
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
              Seus Dados
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label">Nome completo *</label>
                <input {...register('nome')} className={`input ${errors.nome ? 'input-error' : ''}`} placeholder="João da Silva" />
                {errors.nome && <p className="error-msg">{errors.nome.message}</p>}
              </div>
              <div>
                <label className="label">CPF *</label>
                <input
                  {...register('cpf')}
                  className={`input ${errors.cpf ? 'input-error' : ''}`}
                  placeholder="000.000.000-00"
                  maxLength={14}
                />
                {errors.cpf && <p className="error-msg">{errors.cpf.message}</p>}
              </div>
              <div>
                <label className="label">Telefone</label>
                <input {...register('telefone')} className="input" placeholder="(11) 99999-9999" />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Email *</label>
                <input
                  {...register('email')}
                  type="email"
                  className={`input ${errors.email ? 'input-error' : ''}`}
                  placeholder="joao@email.com"
                />
                {errors.email && <p className="error-msg">{errors.email.message}</p>}
              </div>
            </div>
          </div>

          {/* Detalhes do chamado */}
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
              Detalhes da Manifestação
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Categoria *</label>
                  <select
                    {...register('categoria')}
                    className={`input ${errors.categoria ? 'input-error' : ''}`}
                  >
                    <option value="">Selecione...</option>
                    {CATEGORIAS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  {errors.categoria && <p className="error-msg">{errors.categoria.message}</p>}
                </div>
                <div>
                  <label className="label">Subcategoria</label>
                  <select {...register('subcategoria')} className="input" disabled={!categoriaSelecionada}>
                    <option value="">Selecione...</option>
                    {(SUBCATEGORIAS[categoriaSelecionada] || []).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Descrição *</label>
                <textarea
                  {...register('descricao')}
                  rows={5}
                  className={`input resize-none ${errors.descricao ? 'input-error' : ''}`}
                  placeholder="Descreva detalhadamente sua manifestação (mínimo 20 caracteres)..."
                />
                {errors.descricao && <p className="error-msg">{errors.descricao.message}</p>}
              </div>

              <div>
                <label className="label">Endereço do ocorrido</label>
                <input
                  {...register('endereco')}
                  className="input"
                  placeholder="Rua, número, bairro..."
                />
              </div>

              {/* Upload de arquivos */}
              <div>
                <label className="label">Anexos (até 3 arquivos, máx. 5MB cada)</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-primary-400 transition-colors">
                  <input
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx"
                    className="hidden"
                    id="file-upload"
                    onChange={(e) => {
                      const selected = Array.from(e.target.files || [])
                      if (selected.length + files.length > 3) {
                        toast.error('Máximo de 3 arquivos.')
                        return
                      }
                      setFiles((prev) => [...prev, ...selected])
                    }}
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <span className="text-2xl">📎</span>
                    <p className="text-sm text-gray-500 mt-1">
                      Clique para selecionar arquivos
                    </p>
                  </label>
                </div>
                {files.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {files.map((f, i) => (
                      <li key={i} className="flex items-center justify-between text-sm text-gray-600 bg-gray-50 px-3 py-1.5 rounded">
                        <span className="truncate">{f.name}</span>
                        <button
                          type="button"
                          onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                          className="ml-2 text-red-500 hover:text-red-700 shrink-0"
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || criar.isPending}
            className="btn-primary w-full py-3 text-base"
          >
            {criar.isPending ? 'Registrando...' : 'Registrar Chamado'}
          </button>
        </form>
      </div>
    </div>
  )
}
