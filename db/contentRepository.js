import { pool } from './pool.js';

const singletonConfigs = {
  site: {
    table: 'site_settings',
    fields: ['brand_name', 'phone', 'email', 'address', 'cta_text', 'footer_description'],
  },
  hero: {
    table: 'hero_section',
    fields: ['small_heading', 'main_title', 'title_highlight', 'description', 'bg_image_url', 'primary_btn_text', 'secondary_btn_text'],
  },
  about: {
    table: 'about_section',
    fields: ['badge', 'title', 'description', 'experience_years', 'experience_label', 'main_image_url', 'secondary_image_url', 'primary_btn_text', 'secondary_btn_text'],
  },
  services: {
    table: 'services_section',
    fields: ['badge', 'title', 'subtitle', 'feature_card_title', 'feature_card_link_text', 'feature_card_image_url', 'track_badge', 'track_title', 'track_description', 'track_link_text'],
  },
  projects: {
    table: 'projects_section',
    fields: ['title', 'subtitle', 'all_filter_label'],
  },
};

export const collectionConfigs = {
  navItems: { table: 'nav_items', fields: ['parent_id', 'label', 'href', 'sort_order'], orderBy: 'sort_order ASC, id ASC' },
  socialLinks: { table: 'social_links', fields: ['label', 'icon', 'href', 'sort_order'], orderBy: 'sort_order ASC, id ASC' },
  heroCounters: { table: 'hero_counters', fields: ['value', 'label', 'sort_order'], orderBy: 'sort_order ASC, id ASC' },
  aboutFeatures: { table: 'about_features', fields: ['title', 'description', 'icon', 'sort_order'], orderBy: 'sort_order ASC, id ASC' },
  services: { table: 'services', fields: ['title', 'description', 'icon', 'sort_order', 'is_active'], orderBy: 'sort_order ASC, id ASC', activeField: 'is_active' },
  trackRecordStats: { table: 'track_record_stats', fields: ['value', 'label', 'icon', 'sort_order'], orderBy: 'sort_order ASC, id ASC' },
  projectCategories: { table: 'project_categories', fields: ['name', 'slug'], orderBy: 'name ASC, id ASC' },
};

const camelCase = (key) => key.replace(/_([a-z])/g, (_match, letter) => letter.toUpperCase());
const inputValue = (input, field) => input[camelCase(field)] ?? input[field];

function mapRow(row) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [key === 'id' ? 'id' : camelCase(key), key === 'id' ? String(value) : value]),
  );
}

function configFor(name) {
  const config = collectionConfigs[name];
  if (!config) throw new Error(`Unknown collection: ${name}`);
  return config;
}

export function singletonConfig(name) {
  const config = singletonConfigs[name];
  if (!config) throw new Error(`Unknown singleton: ${name}`);
  return config;
}

export async function getSingleton(name, connection = pool) {
  const { table } = singletonConfig(name);
  const [rows] = await connection.execute(`SELECT * FROM ${table} WHERE id = 1 LIMIT 1`);
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function upsertSingleton(name, patch, connection = pool) {
  const config = singletonConfig(name);
  const existing = (await getSingleton(name, connection)) || {};
  const missing = config.fields.filter((field) => existing[camelCase(field)] === undefined && inputValue(patch, field) === undefined);
  if (missing.length) {
    const error = new Error(`Missing required fields: ${missing.map(camelCase).join(', ')}`);
    error.statusCode = 400;
    throw error;
  }
  const values = Object.fromEntries(config.fields.map((field) => [field, existing[camelCase(field)]]));
  for (const field of config.fields) {
    const key = camelCase(field);
    if (inputValue(patch, field) !== undefined) values[field] = inputValue(patch, field);
  }

  const fields = ['id', ...config.fields];
  const params = [1, ...config.fields.map((field) => values[field])];
  const placeholders = fields.map(() => '?').join(', ');
  const updates = config.fields.map((field) => `${field} = VALUES(${field})`).join(', ');
  await connection.execute(
    `INSERT INTO ${config.table} (${fields.join(', ')}) VALUES (${placeholders}) ON DUPLICATE KEY UPDATE ${updates}`,
    params,
  );
  return getSingleton(name, connection);
}

export async function listCollection(name, { publicOnly = false } = {}, connection = pool) {
  const config = configFor(name);
  const where = publicOnly && config.activeField ? ` WHERE ${config.activeField} = TRUE` : '';
  const [rows] = await connection.execute(`SELECT * FROM ${config.table}${where} ORDER BY ${config.orderBy}`);
  return rows.map(mapRow);
}

export async function getCollectionItem(name, id, connection = pool) {
  const config = configFor(name);
  const [rows] = await connection.execute(`SELECT * FROM ${config.table} WHERE id = ? LIMIT 1`, [id]);
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function createCollectionItem(name, input, connection = pool) {
  const config = configFor(name);
  const provided = config.fields.filter((field) => inputValue(input, field) !== undefined);
  if (!provided.length) throw Object.assign(new Error('At least one field is required'), { statusCode: 400 });
  const values = provided.map((field) => inputValue(input, field));
  const [result] = await connection.execute(
    `INSERT INTO ${config.table} (${provided.join(', ')}) VALUES (${provided.map(() => '?').join(', ')})`,
    values,
  );
  return getCollectionItem(name, result.insertId, connection);
}

export async function updateCollectionItem(name, id, input, connection = pool) {
  const config = configFor(name);
  const updates = config.fields.filter((field) => inputValue(input, field) !== undefined);
  if (!updates.length) throw Object.assign(new Error('At least one field is required'), { statusCode: 400 });
  const [result] = await connection.execute(
    `UPDATE ${config.table} SET ${updates.map((field) => `${field} = ?`).join(', ')} WHERE id = ?`,
    [...updates.map((field) => inputValue(input, field)), id],
  );
  if (result.affectedRows === 0) return null;
  return getCollectionItem(name, id, connection);
}

export async function deleteCollectionItem(name, id, connection = pool) {
  const config = configFor(name);
  const [result] = await connection.execute(`DELETE FROM ${config.table} WHERE id = ?`, [id]);
  return result.affectedRows > 0;
}
