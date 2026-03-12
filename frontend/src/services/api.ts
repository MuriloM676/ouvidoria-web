import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Injeta token JWT em todas as requisições
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ouvidoria:token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Redireciona para login se 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('ouvidoria:token')
      localStorage.removeItem('ouvidoria:usuario')
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/painel/login'
      }
    }
    return Promise.reject(error)
  }
)

// ─── Tipos ────────────────────────────────────────────────────────────────────
export type Status =
  | 'ABERTO'
  | 'EM_ANALISE'
  | 'ENCAMINHADO'
  | 'EM_ATENDIMENTO'
  | 'RESOLVIDO'
  | 'INDEFERIDO'

export type Role = 'ADMIN' | 'SERVIDOR'

export interface Cidadao {
  id: string
  nome: string
  cpf: string
  email: string
  telefone?: string
}

export interface Setor {
  id: string
  nome: string
  email: string
}

export interface Historico {
  id: string
  status: Status
  descricao: string
  publica: boolean
  createdAt: string
  autor?: { nome: string; role: Role }
}

export interface Anexo {
  id: string
  url: string
  nome: string
  tamanho: number
}

export interface Chamado {
  id: string
  protocolo: string
  cidadao: Cidadao
  categoria: string
  subcategoria?: string
  descricao: string
  endereco?: string
  status: Status
  setor?: Setor
  anexos: Anexo[]
  historico: Historico[]
  prazo: string
  createdAt: string
  updatedAt: string
}

export interface ChamadoListItem {
  id: string
  protocolo: string
  cidadao: { nome: string; cpf: string; email: string }
  categoria: string
  status: Status
  setor?: { nome: string }
  prazo: string
  createdAt: string
  _count: { anexos: number }
}

export interface Usuario {
  id: string
  nome: string
  email: string
  role: Role
  setor?: Setor
  createdAt: string
}

export interface Metricas {
  total: number
  porStatus: { status: Status; total: number }[]
  porCategoria: { categoria: string; total: number }[]
  vencendoSLA: number
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  pagina: number
  limite: number
  totalPaginas: number
}

export interface ConfiguracaoSLA {
  id: string
  categoria: string
  prazoDias: number
}
