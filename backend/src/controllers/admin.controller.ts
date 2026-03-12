import { Request, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/error.middleware';
import { Role } from '@prisma/client';

// SETORES
const setorSchema = z.object({
  nome: z.string().min(2, 'Nome do setor muito curto.'),
  email: z.string().email('Email inválido.'),
});

export async function listarSetores(_req: Request, res: Response): Promise<void> {
  const setores = await prisma.setor.findMany({
    include: {
      _count: { select: { usuarios: true, chamados: true } },
    },
    orderBy: { nome: 'asc' },
  });
  res.json(setores);
}

export async function criarSetor(req: Request, res: Response): Promise<void> {
  const dados = setorSchema.parse(req.body);
  const setor = await prisma.setor.create({ data: dados });
  res.status(201).json(setor);
}

export async function atualizarSetor(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const dados = setorSchema.partial().parse(req.body);
  const setor = await prisma.setor.update({ where: { id }, data: dados });
  res.json(setor);
}

export async function excluirSetor(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const setor = await prisma.setor.findUnique({
    where: { id },
    include: { _count: { select: { chamados: true } } },
  });

  if (!setor) throw new AppError('Setor não encontrado.', 404);
  if (setor._count.chamados > 0) {
    throw new AppError('Setor possui chamados vinculados e não pode ser excluído.', 409);
  }

  await prisma.setor.delete({ where: { id } });
  res.status(204).send();
}

// USUÁRIOS
const usuarioSchema = z.object({
  nome: z.string().min(2, 'Nome muito curto.'),
  email: z.string().email('Email inválido.'),
  senha: z.string().min(8, 'Senha deve ter mínimo 8 caracteres.'),
  role: z.nativeEnum(Role).default(Role.SERVIDOR),
  setorId: z.string().uuid().nullable().optional(),
});

const usuarioUpdateSchema = usuarioSchema.partial().omit({ senha: true }).extend({
  senha: z.string().min(8).optional(),
});

export async function listarUsuarios(_req: Request, res: Response): Promise<void> {
  const usuarios = await prisma.usuario.findMany({
    select: {
      id: true,
      nome: true,
      email: true,
      role: true,
      setor: true,
      createdAt: true,
    },
    orderBy: { nome: 'asc' },
  });
  res.json(usuarios);
}

export async function criarUsuario(req: Request, res: Response): Promise<void> {
  const dados = usuarioSchema.parse(req.body);

  const existe = await prisma.usuario.findUnique({ where: { email: dados.email } });
  if (existe) throw new AppError('Email já cadastrado.', 409);

  const senhaHash = await bcrypt.hash(dados.senha, 12);
  const usuario = await prisma.usuario.create({
    data: { ...dados, senha: senhaHash },
    select: { id: true, nome: true, email: true, role: true, setor: true, createdAt: true },
  });

  res.status(201).json(usuario);
}

export async function atualizarUsuario(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const dados = usuarioUpdateSchema.parse(req.body);

  const updateData: any = { ...dados };
  if (dados.senha) {
    updateData.senha = await bcrypt.hash(dados.senha, 12);
  }

  const usuario = await prisma.usuario.update({
    where: { id },
    data: updateData,
    select: { id: true, nome: true, email: true, role: true, setor: true, createdAt: true },
  });

  res.json(usuario);
}

export async function excluirUsuario(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  // Não permite excluir o próprio usuário
  if (req.usuario?.id === id) {
    throw new AppError('Você não pode excluir a sua própria conta.', 400);
  }

  await prisma.usuario.delete({ where: { id } });
  res.status(204).send();
}

// SLAs
const slaSchema = z.object({
  categoria: z.string().min(1),
  prazoDias: z.number().int().min(1).max(365),
});

export async function listarSLAs(_req: Request, res: Response): Promise<void> {
  const slas = await prisma.configuracaoSLA.findMany({ orderBy: { categoria: 'asc' } });
  res.json(slas);
}

export async function atualizarSLA(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { prazoDias } = z.object({ prazoDias: z.number().int().min(1).max(365) }).parse(req.body);
  const sla = await prisma.configuracaoSLA.update({ where: { id }, data: { prazoDias } });
  res.json(sla);
}
