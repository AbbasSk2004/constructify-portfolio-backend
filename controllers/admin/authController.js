import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { env } from '../../config/env.js';
import { pool } from '../../db/pool.js';
import { authCookieOptions } from '../../middleware/auth.js';
import { HttpError } from '../../utils/httpError.js';

export async function login(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) throw new HttpError(400, 'Email and password are required');

    const [rows] = await pool.execute(
      'SELECT id, name, email, password_hash FROM admin_users WHERE email = ? LIMIT 1',
      [email],
    );
    const admin = rows[0];
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      throw new HttpError(401, 'Invalid email or password');
    }

    const token = jwt.sign(
      { sub: String(admin.id), email: admin.email, role: 'admin' },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn },
    );
    res.cookie(env.jwtCookieName, token, {
      ...authCookieOptions(),
      maxAge: env.jwtCookieMaxAgeMs,
    });
    return res.json({ admin: { id: String(admin.id), name: admin.name, email: admin.email } });
  } catch (error) {
    return next(error);
  }
}

export function logout(_req, res) {
  res.clearCookie(env.jwtCookieName, authCookieOptions());
  return res.status(204).send();
}

export async function me(req, res, next) {
  try {
    const [rows] = await pool.execute(
      'SELECT id, name, email FROM admin_users WHERE id = ? LIMIT 1',
      [req.admin.id],
    );
    const admin = rows[0];
    if (!admin) throw new HttpError(401, 'Admin account no longer exists');
    return res.json({ admin: { id: String(admin.id), name: admin.name, email: admin.email } });
  } catch (error) {
    return next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const adminId = Number(req.admin?.id);
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!Number.isInteger(adminId) || adminId < 1) throw new HttpError(401, 'Authentication required');
    if (name.length < 2 || name.length > 120) {
      throw new HttpError(400, 'Name must be between 2 and 120 characters');
    }
    if (email.length > 180 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new HttpError(400, 'Enter a valid email address');
    }
    if (password && (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72)) {
      throw new HttpError(400, 'New password must be between 8 and 72 bytes');
    }

    const [existing] = await pool.execute(
      'SELECT id FROM admin_users WHERE email = ? AND id <> ? LIMIT 1',
      [email, adminId],
    );
    if (existing.length) throw new HttpError(409, 'That email address is already in use');

    const values = [name, email];
    let passwordClause = '';
    if (password) {
      passwordClause = ', password_hash = ?';
      values.push(await bcrypt.hash(password, 12));
    }
    values.push(adminId);

    const [result] = await pool.execute(
      `UPDATE admin_users SET name = ?, email = ?${passwordClause} WHERE id = ?`,
      values,
    );
    if (!result.affectedRows) throw new HttpError(404, 'Admin account not found');

    const token = jwt.sign(
      { sub: String(adminId), email, role: 'admin' },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn },
    );
    res.cookie(env.jwtCookieName, token, {
      ...authCookieOptions(),
      maxAge: env.jwtCookieMaxAgeMs,
    });

    return res.json({ admin: { id: String(adminId), name, email } });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return next(new HttpError(409, 'That email address is already in use'));
    }
    return next(error);
  }
}
