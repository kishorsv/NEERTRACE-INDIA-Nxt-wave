import http from 'http';
import path from 'path';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { CONFIG } from './config';
import { getDatabase } from './storage';
import { notificationService } from './services/notification-service';

// Route handlers
import authRoutes from './routes/auth';
import waterPointRoutes from './routes/water-points';
import reportRoutes from './routes/reports';
import incidentRoutes from './routes/incidents';
import verificationRoutes from './routes/verifications';
import maintenanceRoutes from './routes/maintenance';
import restorationRoutes from './routes/restoration';
import analyticsRoutes from './routes/analytics';
import systemRoutes from './routes/system';
import aiRoutes from './routes/ai';
import uploadRoutes from './routes/uploads';
import assistantRoutes from './routes/assistant';
import translateRoutes from './routes/translate';

const app = express();

// Middlewares
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-session-id']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files for uploads (local storage)
app.use('/uploads', express.static(CONFIG.LOCAL_UPLOADS_DIR));

// Direct health check
app.get('/api/v1/health', (_req: Request, res: Response) => {
  res.json({
    status: 'HEALTHY',
    service: 'NEERTRACE INDIA API',
    pilot: 'Mysuru, Karnataka, India',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Mount REST API Endpoints (/api/v1)
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/water-points', waterPointRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/incidents', incidentRoutes);
app.use('/api/v1/verifications', verificationRoutes);
app.use('/api/v1/maintenance', maintenanceRoutes);
app.use('/api/v1/restoration', restorationRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/system', systemRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/uploads', uploadRoutes);
app.use('/api/v1/assistant', assistantRoutes);
app.use('/api/v1/translate', translateRoutes);

// Health check root
app.get('/', (_req: Request, res: Response) => {
  res.json({
    platform: 'NEERTRACE INDIA',
    tagline: 'Every Drop. Every Location. Every Moment.',
    pilot: 'Mysuru, Karnataka, India',
    status: 'ACTIVE',
    version: '1.0.0'
  });
});

// Centralized error handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[ServerError]', err);
  res.status(err.status || 500).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'An unexpected server error occurred.'
    }
  });
});

// Create HTTP server
const server = http.createServer(app);

// Attach WebSocket server for real-time notifications & updates
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  notificationService.registerClient(ws);
  ws.send(JSON.stringify({
    type: 'CONNECTED',
    payload: {
      message: 'Connected to NEERTRACE Real-Time Intelligence Stream',
      timestamp: new Date().toISOString()
    }
  }));
});

// Start Server
async function startServer() {
  try {
    const db = await getDatabase();
    console.log('[NEERTRACE] Database storage initialized successfully.');

    server.listen(CONFIG.PORT, () => {
      console.log(`=======================================================`);
      console.log(`  NEERTRACE INDIA — Civic Infrastructure Intelligence`);
      console.log(`  Pilot: Mysuru, Karnataka, India`);
      console.log(`  HTTP API Server: http://localhost:${CONFIG.PORT}/api/v1`);
      console.log(`  WebSocket Stream: ws://localhost:${CONFIG.PORT}/ws`);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('[NEERTRACE] Fatal startup error:', err);
    process.exit(1);
  }
}

// Start if not imported as Lambda module
if (process.env.NODE_ENV !== 'test' && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
  startServer();
}

export { app, server, startServer };
