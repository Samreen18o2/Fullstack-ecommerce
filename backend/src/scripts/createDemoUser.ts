import mongoose from 'mongoose';
import User from '../models/User';
import connectDB from '../config/database';

const createDemoUser = async () => {
  try {
    // Connect to database
    await connectDB();

    // Check if demo user already exists
    const existingUser = await User.findOne({ email: 'demo@shopmart.com' });
    if (existingUser) {
      console.log('Demo user already exists');
      process.exit(0);
    }

    // Create demo customer user
    const demoUser = await User.create({
      firstName: 'Demo',
      lastName: 'Customer',
      email: 'demo@shopmart.com',
      password: 'demo123',
      role: 'customer',
      isActive: true
    });

    console.log('✅ Demo customer user created successfully!');
    console.log('Email: demo@shopmart.com');
    console.log('Password: demo123');
    console.log('Role: customer');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating demo user:', error);
    process.exit(1);
  }
};

createDemoUser();
