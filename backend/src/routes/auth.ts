import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_distributed_ticketing_system_key_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// 1. REGISTER ENDPOINT
router.post('/register', async (req: AuthRequest, res: Response) => {
  const { username, email, password, role, full_name } = req.body;
  const finalUsername = username || full_name;

  // Basic input validation
  if (!finalUsername || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password are required' });
  }

  try {
    // Check if username or email already exists in MongoDB
    const existingUser = await User.findOne({
      $or: [
        { username: finalUsername.trim() },
        { email: email.trim().toLowerCase() }
      ]
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already registered' });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Validate role (default to customer if invalid or not specified)
    const userRole = (role === 'admin' || role === 'customer') ? role : 'customer';

    // Insert user into MongoDB
    const newUser = new User({
      username: finalUsername.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role: userRole,
    });
    
    await newUser.save();

    // Generate JWT token
    const token = jwt.sign(
      { id: newUser._id, username: newUser.username, email: newUser.email, role: newUser.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN as any }
    );

    return res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email,
        role: newUser.role,
        createdAt: newUser.createdAt
      },
      token
    });
  } catch (error: any) {
    console.error('❌ Register error:', error);
    return res.status(500).json({ error: 'Server error during user registration' });
  }
});

// 2. LOGIN ENDPOINT
router.post('/login', async (req: AuthRequest, res: Response) => {
  const { email, password } = req.body; // 'email' can contain username or email address

  if (!email || !password) {
    return res.status(400).json({ error: 'Email/Username and password are required' });
  }

  try {
    // Query user by email or username in MongoDB
    const user = await User.findOne({
      $or: [
        { email: email.trim().toLowerCase() },
        { username: email.trim() }
      ]
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, username: user.username, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN as any }
    );

    return res.json({
      message: 'Login successful',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      },
      token
    });
  } catch (error: any) {
    console.error('❌ Login error:', error);
    return res.status(500).json({ error: 'Server error during login' });
  }
});

// 3. GET CURRENT USER PROFILE (PROTECTED)
router.get('/me', authenticateToken, (req: AuthRequest, res: Response) => {
  return res.json({ user: req.user });
});

export default router;
