import { pool } from './pool.js';

function mapProject(row, galleryImages = []) {
  return {
    id: String(row.id),
    title: row.title,
    category: row.category_name,
    categorySlug: row.category_slug,
    description: row.description,
    imageUrl: row.image_url,
    galleryImages,
    sortOrder: Number(row.sort_order),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function attachGallery(rows, connection = pool) {
  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id);
  const placeholders = ids.map(() => '?').join(',');
  const [images] = await connection.execute(
    `SELECT project_id, image_url
       FROM project_images
      WHERE project_id IN (${placeholders})
      ORDER BY project_id, sort_order, id`,
    ids,
  );

  const byProject = new Map();
  for (const image of images) {
    const key = String(image.project_id);
    const list = byProject.get(key) || [];
    list.push(image.image_url);
    byProject.set(key, list);
  }

  return rows.map((row) => mapProject(row, byProject.get(String(row.id)) || []));
}

const projectSelect = `
  SELECT p.id, p.title, p.description, p.image_url, p.sort_order,
         p.is_active, p.created_at, p.updated_at,
         c.name AS category_name, c.slug AS category_slug
    FROM projects p
    JOIN project_categories c ON c.id = p.category_id`;

export async function listProjects({ publicOnly = false, categorySlug } = {}) {
  const clauses = [];
  const params = [];
  if (publicOnly) clauses.push('p.is_active = TRUE');
  if (categorySlug) {
    clauses.push('c.slug = ?');
    params.push(categorySlug);
  }
  const where = clauses.length ? ` WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await pool.execute(
    `${projectSelect}${where} ORDER BY p.sort_order ASC, p.id ASC`,
    params,
  );
  return attachGallery(rows);
}

export async function findProjectById(id, { publicOnly = false, connection = pool } = {}) {
  const where = publicOnly ? ' AND p.is_active = TRUE' : '';
  const [rows] = await connection.execute(
    `${projectSelect} WHERE p.id = ?${where} LIMIT 1`,
    [id],
  );
  const projects = await attachGallery(rows, connection);
  return projects[0] || null;
}

async function categoryIdFor(connection, { categoryId, categorySlug }) {
  if (categoryId !== undefined && categoryId !== null && categoryId !== '') {
    const [rows] = await connection.execute('SELECT id FROM project_categories WHERE id = ? LIMIT 1', [categoryId]);
    if (rows[0]) return rows[0].id;
  }

  if (categorySlug) {
    const [rows] = await connection.execute(
      'SELECT id FROM project_categories WHERE slug = ? LIMIT 1',
      [categorySlug],
    );
    if (rows[0]) return rows[0].id;
  }

  const error = new Error('A valid categoryId or categorySlug is required');
  error.statusCode = 400;
  throw error;
}

async function insertGallery(connection, projectId, galleryImages) {
  if (!galleryImages.length) return;
  const values = galleryImages.map(() => '(?, ?, ?)').join(', ');
  const params = galleryImages.flatMap((imageUrl, index) => [projectId, imageUrl, index + 1]);
  await connection.execute(
    `INSERT INTO project_images (project_id, image_url, sort_order) VALUES ${values}`,
    params,
  );
}

export async function createProject(input) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const categoryId = await categoryIdFor(connection, input);
    const [result] = await connection.execute(
      `INSERT INTO projects
        (category_id, title, description, image_url, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [categoryId, input.title, input.description, input.imageUrl, input.sortOrder, input.isActive],
    );
    await insertGallery(connection, result.insertId, input.galleryImages);
    await connection.commit();
    return findProjectById(result.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateProject(id, input) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const existing = await findProjectById(id, { connection });
    if (!existing) {
      const error = new Error('Project not found');
      error.statusCode = 404;
      throw error;
    }

    const updates = [];
    const params = [];
    if (input.categoryId !== undefined || input.categorySlug !== undefined) {
      updates.push('category_id = ?');
      params.push(await categoryIdFor(connection, input));
    }
    for (const [column, key] of [
      ['title', 'title'],
      ['description', 'description'],
      ['image_url', 'imageUrl'],
      ['sort_order', 'sortOrder'],
      ['is_active', 'isActive'],
    ]) {
      if (input[key] !== undefined) {
        updates.push(`${column} = ?`);
        params.push(input[key]);
      }
    }

    if (updates.length) {
      params.push(id);
      await connection.execute(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`, params);
    }

    if (input.galleryImages !== undefined) {
      await connection.execute('DELETE FROM project_images WHERE project_id = ?', [id]);
      await insertGallery(connection, id, input.galleryImages);
    }

    await connection.commit();
    return findProjectById(id);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteProject(id) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute('DELETE FROM projects WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      const error = new Error('Project not found');
      error.statusCode = 404;
      throw error;
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
