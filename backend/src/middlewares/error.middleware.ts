import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(422).json({
      error: 'Dados inválidos.',
      details: err.flatten().fieldErrors,
    });
    return;
  }

  if (err instanceof Error) {
    // Erros de multer
    if (err.message.includes('Tipo de arquivo')) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (err.message === 'File too large') {
      res.status(400).json({ error: 'Arquivo muito grande. Tamanho máximo: 5MB.' });
      return;
    }
    if (err.message === 'Too many files') {
      res.status(400).json({ error: 'Máximo de 3 arquivos por chamado.' });
      return;
    }

    console.error('[Error]', err.message, err.stack);

    const statusCode = (err as any).statusCode || 500;
    res.status(statusCode).json({ error: err.message });
    return;
  }

  console.error('[Error desconhecido]', err);
  res.status(500).json({ error: 'Erro interno do servidor.' });
}

export class AppError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}
