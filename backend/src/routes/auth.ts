import { Router } from 'express';
import {
  register,
  login,
  me,
  logout,
  getConfig,
} from '../controllers/authController';
import { authenticate, requireIdentity } from '../middleware/auth';

const router = Router();

router.get('/config', getConfig);
router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, requireIdentity, me);
router.post('/logout', authenticate, requireIdentity, logout);

export default router;
