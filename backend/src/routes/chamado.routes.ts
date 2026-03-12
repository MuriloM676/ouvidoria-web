import { Router } from 'express';
import { upload } from '../middlewares/upload.middleware';
import { authMiddleware } from '../middlewares/auth.middleware';
import {
  criarChamadoController,
  acompanharChamadoController,
  listarChamadosController,
  detalharChamadoController,
  atualizarStatusController,
  encaminharChamadoController,
  dashboardController,
  exportarCSVController,
} from '../controllers/chamado.controller';

const router = Router();

// ─── Rotas públicas (Portal do Cidadão) ─────────────────────────────────────
router.post('/', upload.array('anexos', 3), criarChamadoController);
router.get('/acompanhar', acompanharChamadoController);

// ─── Rotas protegidas (Painel Interno) ───────────────────────────────────────
router.use(authMiddleware);

router.get('/dashboard', dashboardController);
router.get('/exportar-csv', exportarCSVController);
router.get('/', listarChamadosController);
router.get('/:id', detalharChamadoController);
router.patch('/:id/status', atualizarStatusController);
router.patch('/:id/encaminhar', encaminharChamadoController);

export default router;
