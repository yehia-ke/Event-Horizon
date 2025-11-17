// Migration script to remove unique constraint on vendorId
// Run this once: node fix-loyalty-index.js

import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const MONGODB_URI = process.env.MONGO_URI;

if (!MONGODB_URI) {
  console.error('❌ MONGO_URI not found in environment variables');
  process.exit(1);
}

async function fixLoyaltyProgramIndex() {
  try {
    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected successfully');

    const db = mongoose.connection.db;
    const collection = db.collection('loyaltyprograms');

    // List all indexes
    console.log('\nCurrent indexes:');
    const indexes = await collection.indexes();
    indexes.forEach(idx => {
      console.log('-', idx.name, JSON.stringify(idx.key));
    });

    // Try to drop the unique vendorId index
    try {
      console.log('\nDropping vendorId unique index...');
      await collection.dropIndex('vendorId_1');
      console.log('✅ Successfully dropped vendorId unique index');
    } catch (err) {
      if (err.message.includes('index not found')) {
        console.log('ℹ️  vendorId unique index not found (already removed or never existed)');
      } else {
        console.error('Error dropping index:', err.message);
      }
    }

    // List indexes after removal
    console.log('\nIndexes after cleanup:');
    const newIndexes = await collection.indexes();
    newIndexes.forEach(idx => {
      console.log('-', idx.name, JSON.stringify(idx.key));
    });

    console.log('\n✅ Migration completed successfully!');
    console.log('You can now apply to the loyalty program again after cancelling.');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
    process.exit(0);
  }
}

fixLoyaltyProgramIndex();
