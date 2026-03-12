import { prisma } from '../lib/prisma';
import { gerarProtocolo } from './protocolo.service';
import { validarCPF, formatarCPF } from './cpf.service';
import { AppError } from '../middlewares/error.middleware';
import { Status } from '@prisma/client';
import path from 'path';
import { adicionarFilaNotificacao } from '../jobs/notificacao.job';

export interface CriarChamadoInput {
  nome: string;
  cpf: string;
  email: string;
  telefone?: string;
  categoria: string;
  subcategoria?: string;
  descricao: string;
  endereco?: string;
  arquivos?: Express.Multer.File[];
}

export interface FiltrosChamado {
  status?: Status;
  categoria?: string;
  setorId?: string;
  dataInicio?: Date;
  dataFim?: Date;
  slaVencendo?: boolean;
  pagina?: number;
  limite?: number;
}

const CATEGORIAS_VALIDAS = [
  'Infraestrutura',
  'Saúde',
  'Educação',
  'Transporte',
  'Meio Ambiente',
  'Iluminação',
  'Outros',
];

export async function criarChamado(input: CriarChamadoInput) {
  if (!validarCPF(input.cpf)) {
    throw new AppError('CPF inválido.');
  }

  if (!CATEGORIAS_VALIDAS.includes(input.categoria)) {
    throw new AppError(`Categoria inválida. Categorias válidas: ${CATEGORIAS_VALIDAS.join(', ')}`);
  }

  const cpfLimpo = formatarCPF(input.cpf);

  // Busca SLA da categoria
  const slaConfig = await prisma.configuracaoSLA.findUnique({
    where: { categoria: input.categoria },
  });
  const prazoDias = slaConfig?.prazoDias ?? 30;
  const prazo = new Date();
  prazo.setDate(prazo.getDate() + prazoDias);

  // Upsert cidadão (se CPF já existe, mantém o registro)
  const cidadao = await prisma.cidadao.upsert({
    where: { cpf: cpfLimpo },
    update: { nome: input.nome, email: input.email, telefone: input.telefone },
    create: {
      nome: input.nome,
      cpf: cpfLimpo,
      email: input.email,
      telefone: input.telefone,
    },
  });

  const protocolo = await gerarProtocolo();

  const chamado = await prisma.chamado.create({
    data: {
      protocolo,
      cidadaoId: cidadao.id,
      categoria: input.categoria,
      subcategoria: input.subcategoria,
      descricao: input.descricao,
      endereco: input.endereco,
      prazo,
      historico: {
        create: {
          status: Status.ABERTO,
          descricao: 'Chamado registrado no sistema.',
          publica: true,
        },
      },
      anexos: input.arquivos
        ? {
            create: input.arquivos.map((file) => ({
              url: `/uploads/${file.filename}`,
              nome: file.originalname,
              tamanho: file.size,
            })),
          }
        : undefined,
    },
    include: {
      cidadao: true,
      anexos: true,
      historico: true,
    },
  });

  // Enfileira email de confirmação
  await adicionarFilaNotificacao({
    tipo: 'CONFIRMACAO',
    chamadoId: chamado.id,
    emailDestino: cidadao.email,
    nomeCidadao: cidadao.nome,
    protocolo: chamado.protocolo,
    categoria: chamado.categoria,
    prazo: chamado.prazo,
  });

  return chamado;
}

export async function buscarChamadoPorProtocolo(cpf: string, protocolo: string) {
  const cpfLimpo = formatarCPF(cpf);

  const chamado = await prisma.chamado.findFirst({
    where: {
      protocolo,
      cidadao: { cpf: cpfLimpo },
    },
    include: {
      setor: true,
      anexos: true,
      historico: {
        where: { publica: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!chamado) {
    throw new AppError('Chamado não encontrado. Verifique o CPF e o protocolo.', 404);
  }

  return chamado;
}

export async function listarChamados(
  usuarioId: string,
  role: string,
  setorId: string | null,
  filtros: FiltrosChamado
) {
  const { pagina = 1, limite = 20, slaVencendo, ...rest } = filtros;
  const skip = (pagina - 1) * limite;

  const where: any = {};

  // Servidores só veem chamados do seu setor
  if (role === 'SERVIDOR' && setorId) {
    where.setorId = setorId;
  }

  if (rest.status) where.status = rest.status;
  if (rest.categoria) where.categoria = rest.categoria;
  if (rest.setorId && role === 'ADMIN') where.setorId = rest.setorId;
  if (rest.dataInicio || rest.dataFim) {
    where.createdAt = {};
    if (rest.dataInicio) where.createdAt.gte = rest.dataInicio;
    if (rest.dataFim) where.createdAt.lte = rest.dataFim;
  }

  // Chamados vencendo SLA (prazo nos próximos 7 dias e em aberto)
  if (slaVencendo) {
    const hoje = new Date();
    const em7Dias = new Date();
    em7Dias.setDate(hoje.getDate() + 7);
    where.prazo = { lte: em7Dias };
    where.status = {
      notIn: [Status.RESOLVIDO, Status.INDEFERIDO],
    };
  }

  const [total, chamados] = await prisma.$transaction([
    prisma.chamado.count({ where }),
    prisma.chamado.findMany({
      where,
      skip,
      take: limite,
      orderBy: { createdAt: 'desc' },
      include: {
        cidadao: { select: { nome: true, cpf: true, email: true } },
        setor: { select: { nome: true } },
        _count: { select: { anexos: true } },
      },
    }),
  ]);

  return {
    data: chamados,
    total,
    pagina,
    limite,
    totalPaginas: Math.ceil(total / limite),
  };
}

export async function buscarChamadoDetalhe(chamadoId: string, role: string, setorId: string | null) {
  const chamado = await prisma.chamado.findUnique({
    where: { id: chamadoId },
    include: {
      cidadao: true,
      setor: true,
      anexos: true,
      historico: {
        orderBy: { createdAt: 'asc' },
        include: {
          autor: { select: { nome: true, role: true } },
        },
      },
    },
  });

  if (!chamado) {
    throw new AppError('Chamado não encontrado.', 404);
  }

  // Verifica permissão de setor
  if (role === 'SERVIDOR' && chamado.setorId && chamado.setorId !== setorId) {
    throw new AppError('Sem permissão para acessar este chamado.', 403);
  }

  return chamado;
}

export async function atualizarStatusChamado(
  chamadoId: string,
  novoStatus: Status,
  descricao: string,
  publica: boolean,
  autorId: string
) {
  const chamado = await prisma.chamado.findUnique({
    where: { id: chamadoId },
    include: { cidadao: true },
  });

  if (!chamado) {
    throw new AppError('Chamado não encontrado.', 404);
  }

  const [chamadoAtualizado] = await prisma.$transaction([
    prisma.chamado.update({
      where: { id: chamadoId },
      data: { status: novoStatus },
      include: { cidadao: true, setor: true },
    }),
    prisma.historico.create({
      data: {
        chamadoId,
        status: novoStatus,
        descricao,
        publica,
        autorId,
      },
    }),
  ]);

  // Notifica cidadão apenas se for entrada pública
  if (publica) {
    await adicionarFilaNotificacao({
      tipo: 'ATUALIZACAO_STATUS',
      chamadoId,
      emailDestino: chamado.cidadao.email,
      nomeCidadao: chamado.cidadao.nome,
      protocolo: chamado.protocolo,
      novoStatus,
      descricao,
    });
  }

  return chamadoAtualizado;
}

export async function encaminharChamado(
  chamadoId: string,
  setorId: string,
  descricao: string,
  autorId: string
) {
  const setor = await prisma.setor.findUnique({ where: { id: setorId } });
  if (!setor) throw new AppError('Setor não encontrado.', 404);

  const chamado = await prisma.chamado.findUnique({
    where: { id: chamadoId },
    include: { cidadao: true },
  });
  if (!chamado) throw new AppError('Chamado não encontrado.', 404);

  const [chamadoAtualizado] = await prisma.$transaction([
    prisma.chamado.update({
      where: { id: chamadoId },
      data: { setorId, status: Status.ENCAMINHADO },
    }),
    prisma.historico.create({
      data: {
        chamadoId,
        status: Status.ENCAMINHADO,
        descricao: descricao || `Chamado encaminhado para o setor: ${setor.nome}.`,
        publica: true,
        autorId,
      },
    }),
  ]);

  await adicionarFilaNotificacao({
    tipo: 'ATUALIZACAO_STATUS',
    chamadoId,
    emailDestino: chamado.cidadao.email,
    nomeCidadao: chamado.cidadao.nome,
    protocolo: chamado.protocolo,
    novoStatus: Status.ENCAMINHADO,
    descricao: `Seu chamado foi encaminhado para o setor de ${setor.nome}.`,
  });

  return chamadoAtualizado;
}

export async function obterMetricasDashboard(role: string, setorId: string | null) {
  const where: any = {};
  if (role === 'SERVIDOR' && setorId) {
    where.setorId = setorId;
  }

  const hoje = new Date();
  const em7Dias = new Date();
  em7Dias.setDate(hoje.getDate() + 7);

  const [porStatus, porCategoria, vencendoSLA, total] = await prisma.$transaction([
    prisma.chamado.groupBy({
      by: ['status'],
      where,
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    }),
    prisma.chamado.groupBy({
      by: ['categoria'],
      where,
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    }),
    prisma.chamado.count({
      where: {
        ...where,
        prazo: { lte: em7Dias },
        status: { notIn: [Status.RESOLVIDO, Status.INDEFERIDO] },
      },
    }),
    prisma.chamado.count({ where }),
  ]);

  return {
    total,
    porStatus: porStatus.map((s) => ({ status: s.status, total: (s._count as { id: number }).id })),
    porCategoria: porCategoria.map((c) => ({ categoria: c.categoria, total: (c._count as { id: number }).id })),
    vencendoSLA,
  };
}

export async function exportarChamadosCSV(dataInicio: Date, dataFim: Date) {
  const chamados = await prisma.chamado.findMany({
    where: {
      createdAt: { gte: dataInicio, lte: dataFim },
    },
    include: {
      cidadao: true,
      setor: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const cabecalho = [
    'Protocolo',
    'Data de Abertura',
    'Cidadão',
    'CPF',
    'Email',
    'Categoria',
    'Subcategoria',
    'Status',
    'Setor',
    'Prazo',
    'Descrição',
  ].join(';');

  const linhas = chamados.map((c) =>
    [
      c.protocolo,
      c.createdAt.toLocaleDateString('pt-BR'),
      `"${c.cidadao.nome}"`,
      c.cidadao.cpf,
      c.cidadao.email,
      c.categoria,
      c.subcategoria || '',
      c.status,
      c.setor?.nome || '',
      c.prazo.toLocaleDateString('pt-BR'),
      `"${c.descricao.replace(/"/g, "'")}"`,
    ].join(';')
  );

  return [cabecalho, ...linhas].join('\n');
}
