import multer from 'multer';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const storage = multer.memoryStorage();

function pdfFileFilter(_req, file, cb) {
  if (file.mimetype !== 'application/pdf') {
    const err = new Error('Only PDF files (application/pdf) are allowed');
    err.statusCode = 400;
    return cb(err, false);
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: pdfFileFilter,
});

/**
 * Wraps multer single-file upload so MulterError (e.g. LIMIT_FILE_SIZE)
 * and MIME rejection errors always return clean HTTP 400 JSON responses.
 */
export function uploadResumePdf(fieldName = 'resume') {
  const middleware = upload.single(fieldName);

  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) return next();

      if (err instanceof multer.MulterError) {
        const message =
          err.code === 'LIMIT_FILE_SIZE'
            ? 'Resume PDF must be 5MB or smaller'
            : err.message;
        return res.status(400).json({
          success: false,
          message,
        });
      }

      const statusCode = err.statusCode || 400;
      return res.status(statusCode).json({
        success: false,
        message: err.message || 'Invalid file upload',
      });
    });
  };
}

export default upload;
