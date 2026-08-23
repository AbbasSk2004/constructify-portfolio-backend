import { Router } from 'express';
import { getHero } from '../../controllers/public/heroController.js';

const router = Router();
router.get('/', getHero('hero'));
export default router;
