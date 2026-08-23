import { findProjectById, listProjects } from '../../db/projectsRepository.js';
import { singletonGetters } from '../../db/sectionsRepository.js';
import { projectId } from '../../utils/projectInput.js';

export async function getProjectItems(req, res, next) {
  try {
    const category = String(req.query.category || '').trim();
    if (category.length > 60) return res.status(400).json({ error: 'category is too long' });
    res.json({ projects: await listProjects({ publicOnly: true, categorySlug: category || undefined }) });
  } catch (error) {
    next(error);
  }
}

export async function getProjects(_req, res, next) {
  try {
    return res.json({ projects: await singletonGetters.projects({ publicOnly: true }) });
  } catch (error) {
    return next(error);
  }
}

export async function getProject(req, res, next) {
  try {
    const project = await findProjectById(projectId(req), { publicOnly: true });
    if (!project) return res.status(404).json({ error: 'Project not found' });
    return res.json({ project });
  } catch (error) {
    return next(error);
  }
}
