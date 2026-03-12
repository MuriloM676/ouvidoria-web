import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, Chamado, ChamadoListItem, Metricas, PaginatedResponse, Status } from '../services/api'

// ─── Listagem com filtros ─────────────────────────────────────────────────────
export function useChamados(params: Record<string, string | number | boolean | undefined> = {}) {
  return useQuery<PaginatedResponse<ChamadoListItem>>({
    queryKey: ['chamados', params],
    queryFn: () => api.get('/chamados', { params }).then((r) => r.data),
  })
}

// ─── Detalhe ─────────────────────────────────────────────────────────────────
export function useChamadoDetalhe(id: string) {
  return useQuery<Chamado>({
    queryKey: ['chamado', id],
    queryFn: () => api.get(`/chamados/${id}`).then((r) => r.data),
    enabled: !!id,
  })
}

// ─── Acompanhar (público) ─────────────────────────────────────────────────────
export function useAcompanharChamado(cpf: string, protocolo: string, enabled: boolean) {
  return useQuery<Chamado>({
    queryKey: ['acompanhar', cpf, protocolo],
    queryFn: () =>
      api.get('/chamados/acompanhar', { params: { cpf, protocolo } }).then((r) => r.data),
    enabled,
    retry: false,
  })
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export function useMetricas() {
  return useQuery<Metricas>({
    queryKey: ['metricas'],
    queryFn: () => api.get('/chamados/dashboard').then((r) => r.data),
    staleTime: 60_000,
  })
}

// ─── Criar chamado (público) ─────────────────────────────────────────────────
export function useCriarChamado() {
  return useMutation({
    mutationFn: (formData: FormData) =>
      api
        .post('/chamados', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
        .then((r) => r.data),
  })
}

// ─── Atualizar status ─────────────────────────────────────────────────────────
export function useAtualizarStatus(chamadoId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { status: Status; descricao: string; publica: boolean }) =>
      api.patch(`/chamados/${chamadoId}/status`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chamado', chamadoId] })
      qc.invalidateQueries({ queryKey: ['chamados'] })
      qc.invalidateQueries({ queryKey: ['metricas'] })
    },
  })
}

// ─── Encaminhar ───────────────────────────────────────────────────────────────
export function useEncaminhar(chamadoId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { setorId: string; descricao?: string }) =>
      api.patch(`/chamados/${chamadoId}/encaminhar`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chamado', chamadoId] })
      qc.invalidateQueries({ queryKey: ['chamados'] })
    },
  })
}
