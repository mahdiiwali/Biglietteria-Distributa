import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import mongoose from 'mongoose';
import authRoutes from './routes/auth';
import eventRoutes from './routes/events';
import seatRoutes from './routes/seats';
import ticketRoutes from './routes/tickets';
import { startLockCleanupJob } from './utils/cleanup';

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app);

// Configure CORS for both HTTP and WebSockets
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
app.use(cors({
  origin: frontendUrl,
  credentials: true,
}));

app.use(express.json());

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/seats', seatRoutes);
app.use('/api/tickets', ticketRoutes);

// Set up Socket.io WebSocket server
const io = new Server(server, {
  cors: {
    origin: frontendUrl,
    methods: ['GET', 'POST'],
    credentials: true,
  }
});

// Store io on global namespace so it can be imported or used in routes
(global as any).io = io;

// Basic HTTP health-check API
app.get('/api/health', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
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
  socket.on('join_event', (eventId: string) => {
    socket.join(`event_${eventId}`);
    console.log(`👤 Client ${socket.id} joined room for Event: ${eventId}`);
  });

  // When a user leaves an event detail page
  socket.on('leave_event', (eventId: string) => {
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
  startLockCleanupJob();
});
