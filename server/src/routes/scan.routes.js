import { Router } from 'express';
import { createScan, getMyScans } from '../controllers/scan.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { uploadResumePdf } from '../middlewares/upload.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createScanBodySchema } from '../validators/scan.validator.js';

const router = Router();

router.use(verifyToken);

router.post(
  '/',
  uploadResumePdf('resume'),
  validate(createScanBodySchema, 'body'),
  createScan
);

router.get('/my', getMyScans);

export default router;
