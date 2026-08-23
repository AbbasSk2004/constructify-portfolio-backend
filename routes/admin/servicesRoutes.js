import { Router } from 'express';
import { getServices, servicesCollection, updateServices } from '../../controllers/admin/servicesController.js';
import { sectionUploads } from '../../middleware/sectionUpload.js';

const router = Router();
const items = servicesCollection('services');
router.get('/', getServices('services'));
router.put('/', sectionUploads, updateServices('services'));
router.get('/items', items.list);
router.post('/items', items.create);
router.get('/items/:id', items.get);
router.put('/items/:id', items.update);
router.delete('/items/:id', items.remove);
export default router;
