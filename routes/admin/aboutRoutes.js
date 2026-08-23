import { Router } from 'express';
import { getAbout, updateAbout } from '../../controllers/admin/aboutController.js';
import { sectionUploads } from '../../middleware/sectionUpload.js';

const router = Router();
router.get('/', getAbout('about'));
router.put('/', sectionUploads, updateAbout('about'));
export default router;
