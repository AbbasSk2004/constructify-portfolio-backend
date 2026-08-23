import {
  createProject,
  deleteProject,
  findProjectById,
  listProjects,
  updateProject,
} from '../../db/projectsRepository.js';
import { uploadImage, uploadImages } from '../../services/mediaService.js';
import { revalidateCache } from '../../services/revalidateCache.js';
import { HttpError } from '../../utils/httpError.js';
import {
  createProjectInput,
  projectId,
  updateProjectInput,
} from '../../utils/projectInput.js';

function filesFromRequest(req) {
  return req.files || {};
}

async function withUploadedUrls(input) {
  const imageUrl = input.imageFile ? await uploadImage(input.imageFile) : input.imageUrl;
  const uploadedGallery = input.galleryFiles.length ? await uploadImages(input.galleryFiles) : [];
  const galleryImages =
    input.galleryImages === undefined && uploadedGallery.length === 0
      ? undefined
      : [...(input.galleryImages || []), ...uploadedGallery];
  return {
    ...input,
    imageUrl,
    ...(galleryImages === undefined ? {} : { galleryImages }),
  };
}

export async function getProjects(_req, res, next) {
  try {
    res.json({ projects: await listProjects() });
  } catch (error) {
    next(error);
  }
}

export async function getProject(req, res, next) {
  try {
    const project = await findProjectById(projectId(req));
    if (!project) return res.status(404).json({ error: 'Project not found' });
    return res.json({ project });
  } catch (error) {
    return next(error);
  }
}

export async function create(req, res, next) {
  try {
    const input = await withUploadedUrls(createProjectInput(req.body, filesFromRequest(req)));
    if (!input.imageUrl) throw new HttpError(400, 'imageUrl or an image upload is required');
    const project = await createProject(input);
    await revalidateCache(['projects']);
    return res.status(201).json({ project });
  } catch (error) {
    return next(error);
  }
}

export async function update(req, res, next) {
  try {
    const input = await withUploadedUrls(updateProjectInput(req.body, filesFromRequest(req)));
    const project = await updateProject(projectId(req), input);
    await revalidateCache(['projects']);
    return res.json({ project });
  } catch (error) {
    return next(error);
  }
}

export async function remove(req, res, next) {
  try {
    await deleteProject(projectId(req));
    await revalidateCache(['projects']);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}
