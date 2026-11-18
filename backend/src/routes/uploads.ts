import { Router, Request, Response } from 'express';
import multer from 'multer';
import { fileStorage } from '../storage/s3-adapter';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// POST /api/v1/uploads/direct (Multipart Form)
router.post(
  '/direct',
  authenticate,
  upload.single('photo'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ success: false, error: 'No image file uploaded.' });
        return;
      }

      const fileUrl = await fileStorage.saveLocalFile(
        req.file.originalname,
        req.file.buffer,
        req.file.mimetype
      );

      res.status(201).json({
        success: true,
        data: {
          fileUrl,
          fileName: req.file.originalname,
          sizeBytes: req.file.size
        }
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

// POST /api/v1/uploads/presigned-url
router.post(
  '/presigned-url',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { fileName, contentType } = req.body;
      if (!fileName || !contentType) {
        res.status(400).json({ success: false, error: 'fileName and contentType are required.' });
        return;
      }

      const urls = await fileStorage.getPresignedUploadUrl(fileName, contentType);
      res.json({
        success: true,
        data: urls
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

export default router;
