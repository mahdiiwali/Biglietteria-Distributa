"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = __importDefault(require("../models/User"));
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_distributed_ticketing_system_key_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
// 1. REGISTER ENDPOINT
router.post('/register', async (req, res) => {
    const { username, email, password, role, full_name } = req.body;
    const finalUsername = username || full_name;
    // Basic input validation
    if (!finalUsername || !email || !password) {
        return res.status(400).json({ error: 'Username, email, and password are required' });
    }
    try {
        // Check if username or email already exists in MongoDB
        const existingUser = await User_1.default.findOne({
            $or: [
                { username: finalUsername.trim() },
                { email: email.trim().toLowerCase() }
            ]
        });
        if (existingUser) {
            return res.status(400).json({ error: 'Username or email already registered' });
        }
        // Hash the password
        const salt = await bcryptjs_1.default.genSalt(10);
        const passwordHash = await bcryptjs_1.default.hash(password, salt);
        // Validate role (default to customer if invalid or not specified)
        const userRole = (role === 'admin' || role === 'customer') ? role : 'customer';
        // Insert user into MongoDB
        const newUser = new User_1.default({
            username: finalUsername.trim(),
            email: email.trim().toLowerCase(),
            passwordHash,
            role: userRole,
        });
        await newUser.save();
        // Generate JWT token
        const token = jsonwebtoken_1.default.sign({ id: newUser._id, username: newUser.username, email: newUser.email, role: newUser.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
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
    }
    catch (error) {
        console.error('❌ Register error:', error);
        return res.status(500).json({ error: 'Server error during user registration' });
    }
});
// 2. LOGIN ENDPOINT
router.post('/login', async (req, res) => {
    const { email, password } = req.body; // 'email' can contain username or email address
    if (!email || !password) {
        return res.status(400).json({ error: 'Email/Username and password are required' });
    }
    try {
        // Query user by email or username in MongoDB
        const user = await User_1.default.findOne({
            $or: [
                { email: email.trim().toLowerCase() },
                { username: email.trim() }
            ]
        });
        if (!user) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }
        // Compare passwords
        const isMatch = await bcryptjs_1.default.compare(password, user.passwordHash);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }
        // Generate JWT token
        const token = jsonwebtoken_1.default.sign({ id: user._id, username: user.username, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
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
    }
    catch (error) {
        console.error('❌ Login error:', error);
        return res.status(500).json({ error: 'Server error during login' });
    }
});
// 3. GET CURRENT USER PROFILE (PROTECTED)
router.get('/me', auth_1.authenticateToken, (req, res) => {
    return res.json({ user: req.user });
});
exports.default = router;
