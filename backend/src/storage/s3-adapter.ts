import fs from 'fs';
import path from 'path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { CONFIG } from '../config';

export class FileStorageService {
  private s3Client?: S3Client;

  constructor() {
    if (CONFIG.STORAGE_MODE === 'dynamodb') {
      this.s3Client = new S3Client({ region: CONFIG.AWS_REGION });
    }
  }

  public async saveLocalFile(fileName: string, buffer: Buffer, mimeType: string): Promise<string> {
    if (this.s3Client) {
      // Cloud S3 upload
      const key = `uploads/${Date.now()}-${fileName}`;
      await this.s3Client.send(new PutObjectCommand({
        Bucket: CONFIG.S3_BUCKET_NAME,
        Key: key,
        Body: buffer,
        ContentType: mimeType
      }));
      return `https://${CONFIG.S3_BUCKET_NAME}.s3.${CONFIG.AWS_REGION}.amazonaws.com/${key}`;
    }

    // Local filesystem storage
    if (!fs.existsSync(CONFIG.LOCAL_UPLOADS_DIR)) {
      fs.mkdirSync(CONFIG.LOCAL_UPLOADS_DIR, { recursive: true });
    }
    const cleanName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const targetPath = path.join(CONFIG.LOCAL_UPLOADS_DIR, cleanName);
    fs.writeFileSync(targetPath, buffer);
    return `/uploads/${cleanName}`;
  }

  public async getPresignedUploadUrl(fileName: string, contentType: string): Promise<{ uploadUrl: string; fileUrl: string }> {
    if (this.s3Client) {
      const key = `uploads/${Date.now()}-${fileName}`;
      const command = new PutObjectCommand({
        Bucket: CONFIG.S3_BUCKET_NAME,
        Key: key,
        ContentType: contentType
      });
      const uploadUrl = await getSignedUrl(this.s3Client, command, { expiresIn: 900 });
      const fileUrl = `https://${CONFIG.S3_BUCKET_NAME}.s3.${CONFIG.AWS_REGION}.amazonaws.com/${key}`;
      return { uploadUrl, fileUrl };
    }

    // Local dev mock presigned URL pointing to local upload endpoint
    const mockKey = `${Date.now()}-${fileName}`;
    return {
      uploadUrl: `/api/v1/uploads/direct`,
      fileUrl: `/uploads/${mockKey}`
    };
  }
}

export const fileStorage = new FileStorageService();
