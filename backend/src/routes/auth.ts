import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../storage';
import { signToken, authenticate, AuthenticatedRequest } from '../middleware/auth';
import { User, UserRole } from '@neertrace/shared';

const router = Router();

// POST /api/v1/auth/register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name, role = 'CITIZEN', phoneNumber } = req.body;

    if (!email || !password || !name) {
      res.status(400).json({ success: false, error: 'Email, password, and name are required.' });
      return;
    }

    const db = await getDatabase();
    const existing = await db.getUserByEmail(email);
    if (existing) {
      res.status(409).json({ success: false, error: 'An account with this email already exists.' });
      return;
    }

    // Role safety check: Citizens cannot register themselves as Super Admin
    let assignedRole: UserRole = 'CITIZEN';
    if (role === 'FIELD_WORKER') assignedRole = 'FIELD_WORKER';
    if (role === 'OPERATIONS_MANAGER') assignedRole = 'OPERATIONS_MANAGER';

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const newUser: User & { passwordHash: string } = {
      id: `usr-${uuidv4().slice(0, 8)}`,
      email: email.toLowerCase().trim(),
      name,
      role: assignedRole,
      phoneNumber,
      emailVerified: true, // Auto-verified for demo/pilot
      reputationScore: 75,
      totalReportsSubmitted: 0,
      totalValidReports: 0,
      createdAt: new Date().toISOString(),
      passwordHash
    };

    const savedUser = await db.saveUser(newUser);
    const token = signToken(savedUser);

    res.status(201).json({
      success: true,
      data: {
        user: savedUser,
        token
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ success: false, error: 'Email and password are required.' });
      return;
    }

    const db = await getDatabase();
    const user = await db.getUserByEmail(email);

    if (!user || !user.passwordHash) {
      res.status(401).json({ success: false, error: 'Invalid email or password.' });
      return;
    }

    const isMatch = bcrypt.compareSync(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ success: false, error: 'Invalid email or password.' });
      return;
    }

    const { passwordHash, ...cleanUser } = user;
    const token = signToken(cleanUser as User);

    // Update last login
    await db.updateUser(cleanUser.id, { lastLoginAt: new Date().toISOString() });

    res.json({
      success: true,
      data: {
        user: cleanUser,
        token
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/auth/me
router.get('/me', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  res.json({
    success: true,
    data: req.user
  });
});

// PATCH /api/v1/auth/preferences (Update user language & voice preferences)
router.patch('/preferences', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { preferredLanguage, voiceEnabled, voiceRate } = req.body;
    const db = await getDatabase();
    const updated = await db.updateUser(req.user!.id, {
      ...(preferredLanguage ? { preferredLanguage } : {}),
      ...(typeof voiceEnabled === 'boolean' ? { voiceEnabled } : {}),
      ...(typeof voiceRate === 'number' ? { voiceRate } : {})
    });

    if (!updated) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    res.json({
      success: true,
      data: updated
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/auth/demo-users (Judge & Tester quick switch helper)
router.get('/demo-users', async (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: [
      { email: 'admin@neertrace.gov.in', password: 'Admin@123', role: 'SUPER_ADMIN', name: 'Dr. Rajesh Rao (Admin)' },
      { email: 'ops@neertrace.gov.in', password: 'Ops@123', role: 'OPERATIONS_MANAGER', name: 'Kavitha Patil (Ops Mgr)' },
      { email: 'ramesh.field@neertrace.gov.in', password: 'Worker@123', role: 'FIELD_WORKER', name: 'Ramesh Gowda (Zone 1 Tech)' },
      { email: 'suresh.field@neertrace.gov.in', password: 'Worker@123', role: 'FIELD_WORKER', name: 'Suresh Kumar (Zone 2 Tech)' },
      { email: 'ananya.citizen@gmail.com', password: 'Citizen@123', role: 'CITIZEN', name: 'Ananya Sharma (Citizen)' },
      { email: 'praveen.citizen@gmail.com', password: 'Citizen@123', role: 'CITIZEN', name: 'Praveen Hegde (Citizen)' }
    ]
  });
});

export default router;
