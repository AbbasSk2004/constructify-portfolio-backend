import { Router } from 'express';
import { getCollection } from '../../controllers/public/collectionsController.js';

const router = Router();
const collections = {
  'nav-items': ['nav-items', 'nav_items'],
  'social-links': ['social-links', 'social_links'],
  'hero-counters': ['hero-counters', 'hero_counters'],
  'about-features': ['about-features', 'about_features'],
  'track-record-stats': ['track-record-stats', 'track_record_stats'],
  'project-categories': ['project-categories', 'project_categories'],
};
for (const [name, paths] of Object.entries(collections)) for (const path of paths) router.get(`/${path}`, getCollection(name === 'nav-items' ? 'navItems' : name === 'social-links' ? 'socialLinks' : name === 'hero-counters' ? 'heroCounters' : name === 'about-features' ? 'aboutFeatures' : name === 'track-record-stats' ? 'trackRecordStats' : 'projectCategories'));

export default router;
