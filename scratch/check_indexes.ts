import dbConnect from '../lib/mongodb';
import mongoose from 'mongoose';

async function checkIndexes() {
  await dbConnect();
  const collections = await mongoose.connection.db.listCollections({ name: 'personils' }).toArray();
  if (collections.length === 0) {
    console.log('Collection personils not found');
    process.exit(0);
  }

  const indexes = await mongoose.connection.db.collection('personils').indexes();
  console.log('Current Indexes on personils:');
  console.log(JSON.stringify(indexes, null, 2));
  process.exit(0);
}

checkIndexes();
