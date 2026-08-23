import { Router } from 'express';
import { getServices, getServicesItems } from '../../controllers/public/servicesController.js';

const router = Router();
router.get('/', getServices('services'));
router.get('/items', getServicesItems('services'));
export default router;
