import { HttpError } from './httpError.js';

function bodyValue(body, key) {
  return body?.[key];
}

export function requiredText(body, key, { max = 5000 } = {}) {
  const value = String(bodyValue(body, key) ?? '').trim();
  if (!value || value.length > max) {
    throw new HttpError(400, `${key} is required and must be at most ${max} characters`);
  }
  return value;
}

export function optionalText(body, key, { max = 5000 } = {}) {
  if (bodyValue(body, key) === undefined) return undefined;
  const value = String(bodyValue(body, key)).trim();
  if (value.length > max) throw new HttpError(400, `${key} must be at most ${max} characters`);
  return value;
}

export function optionalInteger(body, key, fallback) {
  if (bodyValue(body, key) === undefined) return fallback;
  const value = Number(bodyValue(body, key));
  if (!Number.isInteger(value) || value < 0) throw new HttpError(400, `${key} must be a non-negative integer`);
  return value;
}

function categoryId(body) {
  if (body.categoryId === undefined) return undefined;
  const value = Number(body.categoryId);
  if (!Number.isInteger(value) || value < 1) throw new HttpError(400, 'categoryId must be a positive integer');
  return value;
}

export function optionalBoolean(body, key, fallback) {
  if (bodyValue(body, key) === undefined) return fallback;
  const value = bodyValue(body, key);
  if (typeof value === 'boolean') return value;
  if (['true', '1', 'yes', 'on'].includes(String(value).toLowerCase())) return true;
  if (['false', '0', 'no', 'off'].includes(String(value).toLowerCase())) return false;
  throw new HttpError(400, `${key} must be a boolean`);
}

export function optionalUrl(body, key) {
  if (bodyValue(body, key) === undefined) return undefined;
  const value = String(bodyValue(body, key)).trim();
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
  } catch {
    throw new HttpError(400, `${key} must be a valid http(s) URL`);
  }
  return value;
}

export function parseGalleryImages(value) {
  if (value === undefined) return undefined;
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      parsed = value.split(',').map((item) => item.trim()).filter(Boolean);
    }
  }
  if (!Array.isArray(parsed)) throw new HttpError(400, 'galleryImages must be an array of URLs');
  if (parsed.length > 12) throw new HttpError(400, 'galleryImages may contain at most 12 URLs');
  return parsed.map((item) => {
    const url = String(item).trim();
    try {
      const parsedUrl = new URL(url);
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error();
    } catch {
      throw new HttpError(400, 'galleryImages must contain only valid http(s) URLs');
    }
    return url;
  });
}

export function projectId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'Project id must be a positive integer');
  return id;
}

export function createProjectInput(body, files = {}) {
  const imageFile = files.image?.[0];
  const imageUrl = imageFile ? undefined : optionalUrl(body, 'imageUrl');
  if (!imageFile && !imageUrl) throw new HttpError(400, 'imageUrl or an image upload is required');
  return {
    categoryId: categoryId(body),
    categorySlug: optionalText(body, 'categorySlug', { max: 60 }),
    title: requiredText(body, 'title', { max: 180 }),
    description: requiredText(body, 'description'),
    imageUrl,
    sortOrder: optionalInteger(body, 'sortOrder', 1),
    isActive: optionalBoolean(body, 'isActive', true),
    galleryImages: parseGalleryImages(body.galleryImages) || [],
    imageFile,
    galleryFiles: files.gallery || [],
  };
}

export function updateProjectInput(body, files = {}) {
  const imageFile = files.image?.[0];
  const imageUrl = imageFile ? undefined : optionalUrl(body, 'imageUrl');
  const galleryImages = parseGalleryImages(body.galleryImages);
  return {
    categoryId: categoryId(body),
    categorySlug: optionalText(body, 'categorySlug', { max: 60 }),
    title: optionalText(body, 'title', { max: 180 }),
    description: optionalText(body, 'description'),
    ...(imageUrl ? { imageUrl } : {}),
    sortOrder: optionalInteger(body, 'sortOrder'),
    isActive: optionalBoolean(body, 'isActive'),
    ...(galleryImages !== undefined ? { galleryImages } : {}),
    imageFile,
    galleryFiles: files.gallery || [],
  };
}
