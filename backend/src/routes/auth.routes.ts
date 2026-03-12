import { Router } from 'express';
import { login, perfil } from '../controllers/auth.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

router.post('/login', login);
router.get('/me', authMiddleware, perfil);

export default router;
