import { prisma } from '../lib/prisma';

/**
 * Gera o número de protocolo no formato OUV-{ANO}-{SEQUENCIAL 5 dígitos}
 * Ex: OUV-2024-00001
 */
export async function gerarProtocolo(): Promise<string> {
  const ano = new Date().getFullYear();
  const prefixo = `OUV-${ano}-`;

  // Busca o último protocolo do ano atual
  const ultimo = await prisma.chamado.findFirst({
    where: {
      protocolo: {
        startsWith: prefixo,
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
    select: {
      protocolo: true,
    },
  });

  let sequencial = 1;
  if (ultimo) {
    const partes = ultimo.protocolo.split('-');
    sequencial = parseInt(partes[2], 10) + 1;
  }

  const sequencialFormatado = String(sequencial).padStart(5, '0');
  return `${prefixo}${sequencialFormatado}`;
}
