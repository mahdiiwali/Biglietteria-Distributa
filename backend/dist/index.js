"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = require("./config/db");
const mongoose_1 = __importDefault(require("mongoose"));
const auth_1 = __importDefault(require("./routes/auth"));
const events_1 = __importDefault(require("./routes/events"));
const seats_1 = __importDefault(require("./routes/seats"));
const tickets_1 = __importDefault(require("./routes/tickets"));
const cleanup_1 = require("./utils/cleanup");
// Load environment variables
dotenv_1.default.config();
// Connect to MongoDB
(0, db_1.connectDB)();
const app = (0, express_1.default)();
const server = http_1.default.createServer(app);
// Configure CORS for both HTTP and WebSockets
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
app.use((0, cors_1.default)({
    origin: frontendUrl,
    credentials: true,
}));
app.use(express_1.default.json());
// Mount API routes
app.use('/api/auth', auth_1.default);
app.use('/api/events', events_1.default);
app.use('/api/seats', seats_1.default);
app.use('/api/tickets', tickets_1.default);
// Set up Socket.io WebSocket server
const io = new socket_io_1.Server(server, {
    cors: {
        origin: frontendUrl,
        methods: ['GET', 'POST'],
        credentials: true,
    }
});
// Store io on global namespace so it can be imported or used in routes
global.io = io;
// Basic HTTP health-check API
app.get('/api/health', (req, res) => {
    const isConnected = mongoose_1.default.connection.readyState === 1;
    res.json({
        status: isConnected ? 'healthy' : 'unhealthy',
        database: isConnected ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
    });
});
// WebSocket connection handling
io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);
    // When a user views a specific event, add them to a socket room for that event
    socket.on('join_event', (eventId) => {
        socket.join(`event_${eventId}`);
        console.log(`👤 Client ${socket.id} joined room for Event: ${eventId}`);
    });
    // When a user leaves an event detail page
    socket.on('leave_event', (eventId) => {
        socket.leave(`event_${eventId}`);
        console.log(`👤 Client ${socket.id} left room for Event: ${eventId}`);
    });
    socket.on('disconnect', () => {
        console.log(`🔌 Client disconnected: ${socket.id}`);
    });
});
// Bind to port
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`🚀 Express server running on port ${PORT}`);
    console.log(`🚀 WebSockets listening for real-time traffic`);
    // Start the background seat lock cleanup job
    (0, cleanup_1.startLockCleanupJob)();
});
