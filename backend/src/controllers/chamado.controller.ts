import { Request, Response } from 'express';
import { z } from 'zod';
import { Status } from '@prisma/client';
import {
  criarChamado,
  buscarChamadoPorProtocolo,
  listarChamados,
  buscarChamadoDetalhe,
  atualizarStatusChamado,
  encaminharChamado,
  obterMetricasDashboard,
  exportarChamadosCSV,
} from '../services/chamado.service';

const criarChamadoSchema = z.object({
  nome: z.string().min(2, 'Nome muito curto.'),
  cpf: z.string().min(11, 'CPF inválido.'),
  email: z.string().email('Email inválido.'),
  telefone: z.string().optional(),
  categoria: z.string().min(1, 'Categoria obrigatória.'),
  subcategoria: z.string().optional(),
  descricao: z.string().min(20, 'A descrição deve ter no mínimo 20 caracteres.'),
  endereco: z.string().optional(),
});

const atualizarStatusSchema = z.object({
  status: z.nativeEnum(Status),
  descricao: z.string().min(5, 'Descrição da atualização muito curta.'),
  publica: z.boolean().default(true),
});

const encaminharSchema = z.object({
  setorId: z.string().uuid('ID do setor inválido.'),
  descricao: z.string().optional().default(''),
});

export async function criarChamadoController(req: Request, res: Response): Promise<void> {
  const dados = criarChamadoSchema.parse(req.body);
  const arquivos = req.files as Express.Multer.File[] | undefined;

  const chamado = await criarChamado({ ...dados, arquivos });
  res.status(201).json(chamado);
}

export async function acompanharChamadoController(req: Request, res: Response): Promise<void> {
  const { cpf, protocolo } = req.query as { cpf: string; protocolo: string };

  if (!cpf || !protocolo) {
    res.status(400).json({ error: 'CPF e protocolo são obrigatórios.' });
    return;
  }

  const chamado = await buscarChamadoPorProtocolo(cpf, protocolo);
  res.json(chamado);
}

export async function listarChamadosController(req: Request, res: Response): Promise<void> {
  const { status, categoria, setorId, dataInicio, dataFim, slaVencendo, pagina, limite } =
    req.query as Record<string, string>;

  const chamados = await listarChamados(
    req.usuario!.id,
    req.usuario!.role,
    req.usuario!.setorId,
    {
      status: status as Status | undefined,
      categoria,
      setorId,
      dataInicio: dataInicio ? new Date(dataInicio) : undefined,
      dataFim: dataFim ? new Date(dataFim) : undefined,
      slaVencendo: slaVencendo === 'true',
      pagina: pagina ? parseInt(pagina) : 1,
      limite: limite ? parseInt(limite) : 20,
    }
  );

  res.json(chamados);
}

export async function detalharChamadoController(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const chamado = await buscarChamadoDetalhe(id, req.usuario!.role, req.usuario!.setorId);
  res.json(chamado);
}

export async function atualizarStatusController(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { status, descricao, publica } = atualizarStatusSchema.parse(req.body);

  const chamado = await atualizarStatusChamado(id, status, descricao, publica, req.usuario!.id);
  res.json(chamado);
}

export async function encaminharChamadoController(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { setorId, descricao } = encaminharSchema.parse(req.body);

  const chamado = await encaminharChamado(id, setorId, descricao, req.usuario!.id);
  res.json(chamado);
}

export async function dashboardController(req: Request, res: Response): Promise<void> {
  const metricas = await obterMetricasDashboard(req.usuario!.role, req.usuario!.setorId);
  res.json(metricas);
}

export async function exportarCSVController(req: Request, res: Response): Promise<void> {
  const { dataInicio, dataFim } = req.query as { dataInicio?: string; dataFim?: string };

  const inicio = dataInicio ? new Date(dataInicio) : new Date(new Date().setMonth(new Date().getMonth() - 1));
  const fim = dataFim ? new Date(dataFim) : new Date();

  const csv = await exportarChamadosCSV(inicio, fim);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="chamados-${inicio.toISOString().split('T')[0]}-${fim.toISOString().split('T')[0]}.csv"`
  );
  res.send('\uFEFF' + csv); // BOM para UTF-8 no Excel
}
