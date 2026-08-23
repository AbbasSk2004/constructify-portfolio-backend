import { Router } from 'express';
import { getSite, updateSite } from '../../controllers/admin/siteController.js';

const router = Router();
router.get('/', getSite('site'));
router.put('/', updateSite('site'));
export default router;
