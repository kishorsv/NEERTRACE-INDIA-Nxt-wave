import dotenv from 'dotenv';
import path from 'path';

// Load .env if present
dotenv.config();

export const CONFIG = {
  PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || 'neertrace-super-secure-jwt-secret-key-2026-mysuru',
  JWT_EXPIRY: '7d',
  
  // Storage mode: 'local' (embedded persistent JSON db) or 'dynamodb' (AWS Cloud)
  STORAGE_MODE: process.env.STORAGE_MODE || (process.env.AWS_EXECUTION_ENV ? 'dynamodb' : 'local'),
  
  // AWS Configuration
  AWS_REGION: process.env.AWS_REGION || 'ap-south-1',
  DYNAMODB_TABLE_PREFIX: process.env.DYNAMODB_TABLE_PREFIX || 'neertrace-',
  S3_BUCKET_NAME: process.env.S3_BUCKET_NAME || 'neertrace-evidence-storage',
  COGNITO_USER_POOL_ID: process.env.COGNITO_USER_POOL_ID || '',
  COGNITO_CLIENT_ID: process.env.COGNITO_CLIENT_ID || '',

  // AI Configuration
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',

  // External APIs
  OSM_OVERPASS_API_URL: process.env.OSM_OVERPASS_API_URL || 'https://overpass-api.de/api/interpreter',
  
  // Pilot Details
  PILOT: {
    city: 'Mysuru',
    state: 'Karnataka',
    centerLat: 12.2958,
    centerLng: 76.6394,
    bounds: {
      minLat: 12.2300,
      maxLat: 12.3800,
      minLng: 76.5700,
      maxLng: 76.7300,
    }
  },

  // Local data directory
  LOCAL_DATA_DIR: path.resolve(process.cwd(), 'data'),
  LOCAL_UPLOADS_DIR: path.resolve(process.cwd(), 'uploads')
};
