import multer from 'multer';

// Memory storage with a 2 MB cap: the image goes straight into MongoDB
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } }).single('poster');

export const uploadPoster = (req, res, next) =>
  upload(req, res, (err) => {
    if (err) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? 'Poster must be 2 MB or smaller.' : 'Could not read the uploaded file.';
      return res.status(400).json({ message });
    }
    next();
  });