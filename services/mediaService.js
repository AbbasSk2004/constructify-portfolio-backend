import { v2 as cloudinary } from 'cloudinary';

import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

let configured = false;

function configure() {
  if (configured) return;
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new HttpError(503, 'Cloudinary is not configured for media uploads');
  }
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
  configured = true;
}

function uploadBuffer(buffer, options) {
  configure();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'image', ...options },
      (error, result) => {
        if (error) reject(error);
        else resolve(result.secure_url);
      },
    );
    stream.end(buffer);
  });
}

export function uploadImage(file, folder = 'constructify/projects') {
  return uploadBuffer(file.buffer, { folder });
}

export async function uploadImages(files, folder = 'constructify/projects/gallery') {
  return Promise.all(files.map((file) => uploadImage(file, folder)));
}
