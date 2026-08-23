import multer from 'multer';

export const projectUploads = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 13,
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype.startsWith('image/')) {
      callback(new Error('Only image uploads are supported'));
      return;
    }
    callback(null, true);
  },
}).fields([
  { name: 'image', maxCount: 1 },
  { name: 'gallery', maxCount: 12 },
]);
