// ============================================================
// WebSocket Context — Real-time event updates
// ============================================================
import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3000';

type EventHandler = (data: unknown) => void;

interface WebSocketContextType {
  isConnected: boolean;
  subscribe: (eventName: string, handler: EventHandler) => void;
  unsubscribe: (eventName: string, handler: EventHandler) => void;
  joinEventRoom: (eventId: string) => void;
  leaveEventRoom: (eventId: string) => void;
}

const WebSocketContext = createContext<WebSocketContextType | null>(null);

export function WebSocketProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const handlersRef = useRef<Map<string, Set<EventHandler>>>(new Map());

  useEffect(() => {
    if (!token) return;

    const socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      console.log('[WS] Connected');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('[WS] Disconnected');
      setIsConnected(false);
    });

    // Forward all events to registered handlers
    socket.onAny((eventName: string, data: unknown) => {
      const handlers = handlersRef.current.get(eventName);
      if (handlers) {
        handlers.forEach((handler) => handler(data));
      }
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]);

  const subscribe = useCallback((eventName: string, handler: EventHandler) => {
    if (!handlersRef.current.has(eventName)) {
      handlersRef.current.set(eventName, new Set());
    }
    handlersRef.current.get(eventName)!.add(handler);
  }, []);

  const unsubscribe = useCallback((eventName: string, handler: EventHandler) => {
    handlersRef.current.get(eventName)?.delete(handler);
  }, []);

  const joinEventRoom = useCallback((eventId: string) => {
    socketRef.current?.emit('join_event', eventId);
  }, []);

  const leaveEventRoom = useCallback((eventId: string) => {
    socketRef.current?.emit('leave_event', eventId);
  }, []);

  return (
    <WebSocketContext.Provider
      value={{ isConnected, subscribe, unsubscribe, joinEventRoom, leaveEventRoom }}
    >
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocket() {
  const ctx = useContext(WebSocketContext);
  if (!ctx) throw new Error('useWebSocket must be used within WebSocketProvider');
  return ctx;
}
