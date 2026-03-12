import 'express-async-errors';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';

import authRoutes from './routes/auth.routes';
import chamadoRoutes from './routes/chamado.routes';
import adminRoutes from './routes/admin.routes';
import { errorHandler } from './middlewares/error.middleware';
import { iniciarWorkerNotificacao, pararWorkerNotificacao } from './jobs/notificacao.job';

const app = express();

// ─── Middlewares globais ─────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Servir arquivos de upload
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// ─── Rotas ───────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/chamados', chamadoRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Error Handler ───────────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Inicialização ───────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3333;

const server = app.listen(PORT, () => {
  console.log(`\n🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`   Ambiente: ${process.env.NODE_ENV || 'development'}\n`);
  iniciarWorkerNotificacao();
});

// Graceful shutdown
async function shutdown() {
  console.log('\nEncerrando servidor...');
  await pararWorkerNotificacao();
  server.close(() => {
    console.log('Servidor encerrado.');
    process.exit(0);
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

export default app;
