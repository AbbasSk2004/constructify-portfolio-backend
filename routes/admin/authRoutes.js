import { Router } from 'express';

import { login, logout, me, updateProfile } from '../../controllers/admin/authController.js';
import { requireAdmin } from '../../middleware/auth.js';

const router = Router();
router.post('/login', login);
router.post('/logout', requireAdmin, logout);
router.get('/me', requireAdmin, me);

export const profileRouter = Router();
profileRouter.put('/', requireAdmin, updateProfile);

export default router;
