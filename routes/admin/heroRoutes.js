import { Router } from 'express';
import { getHero, updateHero } from '../../controllers/admin/heroController.js';
import { sectionUploads } from '../../middleware/sectionUpload.js';

const router = Router();
router.get('/', getHero('hero'));
router.put('/', sectionUploads, updateHero('hero'));
export default router;
