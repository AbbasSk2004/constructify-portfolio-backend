import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';

import { env } from './config/env.js';
import { pool } from './db/pool.js';
import { requireAdmin } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/errors.js';
import adminAuthRoutes, { profileRouter as adminProfileRoutes } from './routes/admin/authRoutes.js';
import adminSiteRoutes from './routes/admin/siteRoutes.js';
import adminHeroRoutes from './routes/admin/heroRoutes.js';
import adminAboutRoutes from './routes/admin/aboutRoutes.js';
import adminServicesRoutes from './routes/admin/servicesRoutes.js';
import adminCollectionsRoutes from './routes/admin/collectionsRoutes.js';
import adminProjectsRoutes from './routes/admin/projectsRoutes.js';
import publicSiteRoutes from './routes/public/siteRoutes.js';
import publicHeroRoutes from './routes/public/heroRoutes.js';
import publicAboutRoutes from './routes/public/aboutRoutes.js';
import publicServicesRoutes from './routes/public/servicesRoutes.js';
import publicCollectionsRoutes from './routes/public/collectionsRoutes.js';
import publicProjectsRoutes from './routes/public/projectsRoutes.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Origin is not allowed by CORS'));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  // Admin pages load several protected resources in parallel during SSR.
  // Keep mutation and read endpoints protected while allowing normal dashboard refreshes.
  limit: 500,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

app.get('/health', (_req, res) => res.json({ ok: true, service: 'constructify-api' }));

app.use('/api/public', publicLimiter);
app.use('/api/public/site', publicSiteRoutes);
app.use('/api/public/site-settings', publicSiteRoutes);
app.use('/api/public/site_settings', publicSiteRoutes);
app.use('/api/public/hero', publicHeroRoutes);
app.use('/api/public/hero-section', publicHeroRoutes);
app.use('/api/public/hero_section', publicHeroRoutes);
app.use('/api/public/about', publicAboutRoutes);
app.use('/api/public/about-section', publicAboutRoutes);
app.use('/api/public/about_section', publicAboutRoutes);
app.use('/api/public/services', publicServicesRoutes);
app.use('/api/public/services-section', publicServicesRoutes);
app.use('/api/public/services_section', publicServicesRoutes);
app.use('/api/public/projects', publicProjectsRoutes);
app.use('/api/public/projects-section', publicProjectsRoutes);
app.use('/api/public/projects_section', publicProjectsRoutes);
app.use('/api/public', publicCollectionsRoutes);

app.use('/api/admin/auth', authLimiter, adminAuthRoutes);
app.use('/api/admin/profile', adminLimiter, adminProfileRoutes);
app.use('/api/admin/site', adminLimiter, requireAdmin, adminSiteRoutes);
app.use('/api/admin/site-settings', adminLimiter, requireAdmin, adminSiteRoutes);
app.use('/api/admin/site_settings', adminLimiter, requireAdmin, adminSiteRoutes);
app.use('/api/admin/hero', adminLimiter, requireAdmin, adminHeroRoutes);
app.use('/api/admin/hero-section', adminLimiter, requireAdmin, adminHeroRoutes);
app.use('/api/admin/hero_section', adminLimiter, requireAdmin, adminHeroRoutes);
app.use('/api/admin/about', adminLimiter, requireAdmin, adminAboutRoutes);
app.use('/api/admin/about-section', adminLimiter, requireAdmin, adminAboutRoutes);
app.use('/api/admin/about_section', adminLimiter, requireAdmin, adminAboutRoutes);
app.use('/api/admin/services', adminLimiter, requireAdmin, adminServicesRoutes);
app.use('/api/admin/services-section', adminLimiter, requireAdmin, adminServicesRoutes);
app.use('/api/admin/services_section', adminLimiter, requireAdmin, adminServicesRoutes);
app.use('/api/admin/projects', adminLimiter, requireAdmin, adminProjectsRoutes);
app.use('/api/admin/projects-section', adminLimiter, requireAdmin, adminProjectsRoutes);
app.use('/api/admin/projects_section', adminLimiter, requireAdmin, adminProjectsRoutes);
app.use('/api/admin', adminLimiter, requireAdmin, adminCollectionsRoutes);

app.use(notFound);
app.use(errorHandler);

if (env.nodeEnv !== 'test') {
  const server = app.listen(env.port, () => {
    console.log(`Constructify API listening on http://localhost:${env.port}`);
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      server.close(() => {
        pool.end().finally(() => process.exit(0));
      });
    });
  }
}

export default app;
