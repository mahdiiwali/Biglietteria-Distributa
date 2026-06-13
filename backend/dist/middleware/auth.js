"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = exports.authenticateToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
// Middleware to authenticate JWT tokens
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Extract token from "Bearer <TOKEN>"
    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }
    const jwtSecret = process.env.JWT_SECRET || 'super_secret_distributed_ticketing_system_key_2026';
    jsonwebtoken_1.default.verify(token, jwtSecret, (err, decoded) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        // Attach decoded user info to request object
        req.user = decoded;
        next();
    });
};
exports.authenticateToken = authenticateToken;
// Middleware to restrict access to administrator users only
const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied: administrator privileges required' });
    }
    next();
};
exports.requireAdmin = requireAdmin;
