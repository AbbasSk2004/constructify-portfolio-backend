import multer from 'multer';

export const sectionUploads = multer({
  storage: multer.memoryStorage(),
  limits: { files: 3, fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype.startsWith('image/')) return callback(new Error('Only image uploads are supported'));
    callback(null, true);
  },
}).fields([
  { name: 'bgImage', maxCount: 1 },
  { name: 'mainImage', maxCount: 1 },
  { name: 'secondaryImage', maxCount: 1 },
  { name: 'featureCardImage', maxCount: 1 },
]);
