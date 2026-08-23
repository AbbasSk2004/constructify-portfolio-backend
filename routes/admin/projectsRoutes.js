import { Router } from 'express';

import {
  create,
  getProject,
  getProjects,
  remove,
  update,
} from '../../controllers/admin/projectsController.js';
import { section, sectionGet } from '../../controllers/admin/contentController.js';
import { projectUploads } from '../../middleware/upload.js';

const router = Router();
router.get('/', sectionGet('projects'));
router.put('/', section('projects'));
router.get('/items', getProjects);
router.post('/items', projectUploads, create);
router.get('/items/:id', getProject);
router.put('/items/:id', projectUploads, update);
router.delete('/items/:id', remove);
/* Backward-compatible item paths remain available for existing clients. */
router.post('/', projectUploads, create);
router.get('/:id', getProject);
router.put('/:id', projectUploads, update);
router.delete('/:id', remove);

export default router;
