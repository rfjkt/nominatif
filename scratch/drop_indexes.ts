import dbConnect from '../lib/mongodb';
import mongoose from 'mongoose';

async function dropIndexes() {
  await dbConnect();
  const collection = mongoose.connection.db.collection('personils');
  
  try {
    console.log('Dropping index event_id_1_nrp_1...');
    await collection.dropIndex('event_id_1_nrp_1');
    console.log('Success.');
  } catch (e) {
    console.log('Failed or index does not exist: event_id_1_nrp_1');
  }

  try {
    console.log('Dropping index event_id_1_nrp_1_satuan_id_1...');
    await collection.dropIndex('event_id_1_nrp_1_satuan_id_1');
    console.log('Success.');
  } catch (e) {
    console.log('Failed or index does not exist: event_id_1_nrp_1_satuan_id_1');
  }

  console.log('All requested indexes processed.');
  process.exit(0);
}

dropIndexes();
