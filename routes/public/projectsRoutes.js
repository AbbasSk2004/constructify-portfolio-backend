import { Router } from 'express';

import { getProject, getProjects } from '../../controllers/public/projectsController.js';
import { getProjectItems } from '../../controllers/public/projectsController.js';

const router = Router();
router.get('/', getProjects);
router.get('/items', getProjectItems);
router.get('/:id', getProject);

export default router;
