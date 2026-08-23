import {
  createCollectionItem,
  deleteCollectionItem,
  getCollectionItem,
  listCollection,
  updateCollectionItem,
} from '../../db/contentRepository.js';
import { singletonGetters, updateSection } from '../../db/sectionsRepository.js';
import { revalidateCache } from '../../services/revalidateCache.js';
import { uploadImage } from '../../services/mediaService.js';
import { HttpError } from '../../utils/httpError.js';

function numericId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'Id must be a positive integer');
  return id;
}

export const section = (name) => async (req, res, next) => {
  try {
    const patch = { ...(req.body || {}) };
    const files = req.files || {};
    const imageFields = {
      bgImage: 'bgImageUrl',
      mainImage: 'mainImageUrl',
      secondaryImage: 'secondaryImageUrl',
      featureCardImage: 'featureCardImageUrl',
    };
    for (const [fileField, bodyField] of Object.entries(imageFields)) {
      if (files[fileField]?.[0]) patch[bodyField] = await uploadImage(files[fileField][0], `constructify/${name}`);
    }
    const value = await updateSection(name, patch);
    await revalidateCache([name]);
    return res.json({ [name]: value });
  } catch (error) {
    return next(error);
  }
};

export const sectionGet = (name) => async (_req, res, next) => {
  try {
    return res.json({ [name]: await singletonGetters[name]() });
  } catch (error) {
    return next(error);
  }
};

export const collection = (name) => ({
  list: async (_req, res, next) => {
    try { return res.json({ items: await listCollection(name) }); } catch (error) { return next(error); }
  },
  create: async (req, res, next) => {
    try {
      const item = await createCollectionItem(name, req.body || {});
      await revalidateCache([name]);
      return res.status(201).json({ item });
    } catch (error) { return next(error); }
  },
  get: async (req, res, next) => {
    try {
      const item = await getCollectionItem(name, numericId(req));
      if (!item) return res.status(404).json({ error: 'Item not found' });
      return res.json({ item });
    } catch (error) { return next(error); }
  },
  update: async (req, res, next) => {
    try {
      const item = await updateCollectionItem(name, numericId(req), req.body || {});
      if (!item) return res.status(404).json({ error: 'Item not found' });
      await revalidateCache([name]);
      return res.json({ item });
    } catch (error) { return next(error); }
  },
  remove: async (req, res, next) => {
    try {
      if (!(await deleteCollectionItem(name, numericId(req)))) return res.status(404).json({ error: 'Item not found' });
      await revalidateCache([name]);
      return res.status(204).send();
    } catch (error) { return next(error); }
  },
});
