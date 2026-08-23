import { singletonGetters } from '../../db/sectionsRepository.js';
import { listCollection } from '../../db/contentRepository.js';

export const section = (name) => async (_req, res, next) => {
  try {
    const value = name === 'projects' || name === 'services'
      ? await singletonGetters[name]({ publicOnly: true })
      : await singletonGetters[name]();
    res.json({ [name]: value });
  } catch (error) {
    next(error);
  }
};

export const collection = (name) => async (_req, res, next) => {
  try {
    res.json({ items: await listCollection(name, { publicOnly: true }) });
  } catch (error) {
    next(error);
  }
};
