import { Router } from 'express';
import { authMiddleware, adminOnly } from '../middlewares/auth.middleware';
import {
  listarSetores,
  criarSetor,
  atualizarSetor,
  excluirSetor,
  listarUsuarios,
  criarUsuario,
  atualizarUsuario,
  excluirUsuario,
  listarSLAs,
  atualizarSLA,
} from '../controllers/admin.controller';

const router = Router();

// Todas as rotas admin exigem autenticação + role ADMIN
router.use(authMiddleware, adminOnly);

// Setores
router.get('/setores', listarSetores);
router.post('/setores', criarSetor);
router.put('/setores/:id', atualizarSetor);
router.delete('/setores/:id', excluirSetor);

// Usuários
router.get('/usuarios', listarUsuarios);
router.post('/usuarios', criarUsuario);
router.put('/usuarios/:id', atualizarUsuario);
router.delete('/usuarios/:id', excluirUsuario);

// SLAs
router.get('/slas', listarSLAs);
router.put('/slas/:id', atualizarSLA);

export default router;
