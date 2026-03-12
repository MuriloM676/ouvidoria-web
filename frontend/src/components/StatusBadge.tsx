import { Status } from '../services/api'

const STATUS_CONFIG: Record<
  Status,
  { label: string; className: string }
> = {
  ABERTO: { label: 'Aberto', className: 'bg-blue-100 text-blue-800' },
  EM_ANALISE: { label: 'Em Análise', className: 'bg-yellow-100 text-yellow-800' },
  ENCAMINHADO: { label: 'Encaminhado', className: 'bg-purple-100 text-purple-800' },
  EM_ATENDIMENTO: { label: 'Em Atendimento', className: 'bg-orange-100 text-orange-800' },
  RESOLVIDO: { label: 'Resolvido', className: 'bg-green-100 text-green-800' },
  INDEFERIDO: { label: 'Indeferido', className: 'bg-red-100 text-red-800' },
}

export function StatusBadge({ status }: { status: Status }) {
  const config = STATUS_CONFIG[status] ?? { label: status, className: 'bg-gray-100 text-gray-800' }
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  )
}
