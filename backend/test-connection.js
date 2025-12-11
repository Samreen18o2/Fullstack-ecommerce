const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://Samreen:Samreen999@cluster0.p0occuy.mongodb.net/taskmanager?retryWrites=true&w=majority&appName=Cluster0';

async function testConnection() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB successfully');
    
    // Test creating a simple document
    const testSchema = new mongoose.Schema({
      name: String,
      price: Number
    });
    
    const TestModel = mongoose.model('Test', testSchema);
    
    const testDoc = new TestModel({
      name: 'Test Document',
      price: 10.99
    });
    
    await testDoc.save();
    console.log('✅ Successfully created test document');
    
    // Clean up
    await TestModel.deleteOne({ _id: testDoc._id });
    console.log('✅ Cleaned up test document');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
  }
}

testConnection();
