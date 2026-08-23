import { Router } from 'express';
import { collection } from '../../controllers/admin/collectionsController.js';

const router = Router();
const collections = {
  navItems: ['nav-items', 'nav_items'], socialLinks: ['social-links', 'social_links'],
  heroCounters: ['hero-counters', 'hero_counters'], aboutFeatures: ['about-features', 'about_features'],
  trackRecordStats: ['track-record-stats', 'track_record_stats'], projectCategories: ['project-categories', 'project_categories'],
};
for (const [name, paths] of Object.entries(collections)) for (const path of paths) {
  const handlers = collection(name);
  router.get(`/${path}`, handlers.list);
  router.post(`/${path}`, handlers.create);
  router.get(`/${path}/:id`, handlers.get);
  router.put(`/${path}/:id`, handlers.update);
  router.delete(`/${path}/:id`, handlers.remove);
}

export default router;
