import { Queue, Worker, Job } from 'bullmq';
import { enviarEmailConfirmacao, enviarEmailAtualizacaoStatus } from '../services/email.service';

const redisConnection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null as null,
};

export type TipoNotificacao = 'CONFIRMACAO' | 'ATUALIZACAO_STATUS';

export interface NotificacaoJobData {
  tipo: TipoNotificacao;
  chamadoId: string;
  emailDestino: string;
  nomeCidadao: string;
  protocolo: string;
  categoria?: string;
  prazo?: Date;
  novoStatus?: string;
  descricao?: string;
}

const FILA_NOME = 'notificacoes';

export const notificacaoQueue = new Queue<NotificacaoJobData>(FILA_NOME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

export async function adicionarFilaNotificacao(data: NotificacaoJobData): Promise<void> {
  await notificacaoQueue.add(`${data.tipo}-${data.chamadoId}` as string, data);
}

let worker: Worker | null = null;

export function iniciarWorkerNotificacao(): void {
  worker = new Worker<NotificacaoJobData>(
    FILA_NOME,
    async (job: Job<NotificacaoJobData>) => {
      const data = job.data;

      if (data.tipo === 'CONFIRMACAO') {
        await enviarEmailConfirmacao({
          to: data.emailDestino,
          nomeCidadao: data.nomeCidadao,
          protocolo: data.protocolo,
          categoria: data.categoria!,
          prazo: new Date(data.prazo!),
        });
      } else if (data.tipo === 'ATUALIZACAO_STATUS') {
        await enviarEmailAtualizacaoStatus({
          to: data.emailDestino,
          nomeCidadao: data.nomeCidadao,
          protocolo: data.protocolo,
          novoStatus: data.novoStatus!,
          descricao: data.descricao!,
        });
      }

      console.log(`[Notificacao] Email enviado para ${data.emailDestino} — ${data.tipo}`);
    },
    { connection: redisConnection }
  );

  worker.on('completed', (job) => {
    console.log(`[Notificacao] Job ${job.id} concluído.`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[Notificacao] Job ${job?.id} falhou:`, err.message);
  });

  console.log('[Notificacao] Worker iniciado.');
}

export async function pararWorkerNotificacao(): Promise<void> {
  if (worker) {
    await worker.close();
    worker = null;
  }
}
