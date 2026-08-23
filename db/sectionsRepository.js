import { pool } from './pool.js';
import { getSingleton, listCollection, upsertSingleton } from './contentRepository.js';
import { listProjects } from './projectsRepository.js';

export async function getSiteBundle(connection = pool) {
  const rows = await listCollection('navItems', {}, connection);
  const byParent = new Map();
  for (const row of rows) {
    const parent = row.parentId === null ? null : String(row.parentId);
    const children = byParent.get(parent) || [];
    children.push(row);
    byParent.set(parent, children);
  }
  const navItems = (byParent.get(null) || []).map((item) => ({
    ...item,
    ...(byParent.has(item.id) ? { children: byParent.get(item.id) } : {}),
  }));
  return {
    ...(await getSingleton('site', connection) || {}),
    navItems,
    socials: await listCollection('socialLinks', {}, connection),
  };
}

export async function getHeroBundle(connection = pool) {
  return { ...(await getSingleton('hero', connection) || {}), counters: await listCollection('heroCounters', {}, connection) };
}

export async function getAboutBundle(connection = pool) {
  return { ...(await getSingleton('about', connection) || {}), features: await listCollection('aboutFeatures', {}, connection) };
}

export async function getServicesBundle({ publicOnly = false } = {}, connection = pool) {
  const section = await getSingleton('services', connection);
  return {
    ...(section || {}),
    items: await listCollection('services', { publicOnly }, connection),
    trackRecord: {
      badge: section?.trackBadge || '',
      title: section?.trackTitle || '',
      description: section?.trackDescription || '',
      linkText: section?.trackLinkText || '',
      stats: await listCollection('trackRecordStats', {}, connection),
    },
  };
}

export async function getProjectsBundle({ publicOnly = false } = {}, connection = pool) {
  return {
    ...(await getSingleton('projects', connection) || {}),
    items: await listProjects({ publicOnly }),
    categories: await listCollection('projectCategories', {}, connection),
  };
}

export const singletonGetters = {
  site: getSiteBundle, hero: getHeroBundle, about: getAboutBundle,
  services: getServicesBundle, projects: getProjectsBundle,
};

export async function updateSection(name, patch, connection = pool) {
  return upsertSingleton(name, patch, connection);
}
