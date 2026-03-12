import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, Setor, Usuario, ConfiguracaoSLA } from '../services/api'

// ─── Setores ─────────────────────────────────────────────────────────────────
export function useSetores() {
  return useQuery<(Setor & { _count: { usuarios: number; chamados: number } })[]>({
    queryKey: ['setores'],
    queryFn: () => api.get('/admin/setores').then((r) => r.data),
  })
}

export function useCriarSetor() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { nome: string; email: string }) =>
      api.post('/admin/setores', data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['setores'] }),
  })
}

export function useAtualizarSetor() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; nome?: string; email?: string }) =>
      api.put(`/admin/setores/${id}`, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['setores'] }),
  })
}

export function useExcluirSetor() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/admin/setores/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['setores'] }),
  })
}

// ─── Usuários ─────────────────────────────────────────────────────────────────
export function useUsuarios() {
  return useQuery<Usuario[]>({
    queryKey: ['usuarios'],
    queryFn: () => api.get('/admin/usuarios').then((r) => r.data),
  })
}

export function useCriarUsuario() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: {
      nome: string
      email: string
      senha: string
      role: string
      setorId?: string | null
    }) => api.post('/admin/usuarios', data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['usuarios'] }),
  })
}

export function useAtualizarUsuario() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; [k: string]: any }) =>
      api.put(`/admin/usuarios/${id}`, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['usuarios'] }),
  })
}

export function useExcluirUsuario() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/admin/usuarios/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['usuarios'] }),
  })
}

// ─── SLAs ─────────────────────────────────────────────────────────────────────
export function useSLAs() {
  return useQuery<ConfiguracaoSLA[]>({
    queryKey: ['slas'],
    queryFn: () => api.get('/admin/slas').then((r) => r.data),
  })
}

export function useAtualizarSLA() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, prazoDias }: { id: string; prazoDias: number }) =>
      api.put(`/admin/slas/${id}`, { prazoDias }).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['slas'] }),
  })
}
