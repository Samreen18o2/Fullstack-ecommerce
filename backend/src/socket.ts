import http from 'http';
import { Server as IOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from './models/User';

const JWT_SECRET = process.env.JWT_SECRET;

type SocketUser = {
  id: string;
  role: 'admin' | 'customer';
};

let io: IOServer | null = null;

// Configure Socket.IO CORS origins dynamically
const getSocketCorsOrigins = (): string[] => {
  if (process.env.NODE_ENV === 'production') {
    const origins: string[] = [];
    
    // Add frontend URLs from environment variables
    if (process.env.FRONTEND_URL) {
      origins.push(process.env.FRONTEND_URL);
    }
    if (process.env.ADMIN_URL) {
      origins.push(process.env.ADMIN_URL);
    }
    
    // Fallback to allow all if no specific URLs set (for initial setup)
    return origins.length > 0 ? origins : ['*'];
  }
  
  // Development: allow localhost ports
  return ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'];
};

export const initSocket = (server: http.Server) => {
  if (!JWT_SECRET) {
    console.error('Socket initialization failed: JWT_SECRET is not set');
    return;
  }
  const jwtSecret = JWT_SECRET as string;

  io = new IOServer(server, {
    cors: {
      origin: getSocketCorsOrigins(),
      credentials: true
    }
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers.authorization?.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.split(' ')[1]
          : undefined);

      if (!token) {
        // Silently reject - don't send error message to prevent console spam
        return next(new Error('Authentication token missing'));
      }

      const payload = jwt.verify(token, jwtSecret) as { id: string };
      if (!payload?.id) {
        return next(new Error('Invalid token payload'));
      }

      const user = await User.findById(payload.id).select('role');
      if (!user) {
        return next(new Error('User not found'));
      }

      const socketUser: SocketUser = { id: payload.id, role: user.role as 'admin' | 'customer' };
      socket.data.user = socketUser;

      socket.join(`user:${socketUser.id}`);
      if (socketUser.role === 'admin') {
        socket.join('admins');
      }

      next();
    } catch (error) {
      // Silently reject authentication failures to prevent console spam
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as SocketUser | undefined;
    console.log('Socket connected:', user?.id ?? 'unknown');

    socket.on('disconnect', () => {
      console.log('Socket disconnected:', user?.id ?? 'unknown');
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io has not been initialised');
  }

  return io;
};

