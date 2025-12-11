import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import http from 'http';
import connectDB from './config/database';
import productRoutes from './routes/products';
import contactRoutes from './routes/contact';
import authRoutes from './routes/auth';
import paymentRoutes from './routes/payment';
import reviewRoutes from './routes/reviews';
import userRoutes from './routes/users';
import orderRoutes from './routes/orders';
import recommendationRoutes from './routes/recommendations';
import returnRoutes from './routes/returns';
import { initSocket } from './socket';

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.set('etag', false);
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
// Configure CORS origins dynamically
const getCorsOrigins = (): string[] => {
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

app.use(cors({
  origin: getCorsOrigins(),
  credentials: true
}));
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve static files from uploads directory with CORS headers
app.use('/uploads', (req, res, next) => {
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(200).end();
  }
  // Set Cross-Origin-Resource-Policy header to allow cross-origin access
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Access-Control-Allow-Origin', '*');
  next();
}, express.static(path.join(__dirname, '../../public/uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/users', userRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/returns', returnRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const server = http.createServer(app);
initSocket(server);

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🛍️  Products API: http://localhost:${PORT}/api/products`);
});
