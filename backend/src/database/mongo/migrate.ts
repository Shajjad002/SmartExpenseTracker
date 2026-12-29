import { config } from 'dotenv';
import mongoose from 'mongoose';

config({ quiet: true });

/** Apply the additive Sprint 7 MongoDB migration to the configured database. */
async function migrateMongoDatabase() {
  if ((process.env.DB_TYPE ?? '').toLowerCase() !== 'mongodb')
    throw new Error('DB_TYPE must be mongodb.');
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || process.env.DB_NAME;
  if (!uri || !dbName) throw new Error('MONGODB_URI and MONGODB_DB_NAME are required.');

  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 10000 });
  try {
    const db = mongoose.connection.db;
    if (!db) throw new Error('MongoDB connection is unavailable.');
    const migrations = db.collection<{ _id: string; appliedAt: Date }>('_schema_migrations');
    const migrationId = '20261229-sprint7-goal-contributions';
    if (await migrations.findOne({ _id: migrationId })) {
      console.log('Sprint 7 MongoDB migration already applied.');
      return;
    }

    const items = db.collection('planning_items');
    await items.createIndex({ userId: 1, kind: 1, createdAt: -1 });
    const result = await items.updateMany(
      { kind: 'goals', contributionLog: { $exists: false } },
      { $set: { contributionLog: '[]' } },
    );
    await migrations.updateOne(
      { _id: migrationId },
      { $setOnInsert: { appliedAt: new Date() } },
      { upsert: true },
    );
    console.log('Sprint 7 MongoDB migration applied.');
    console.log('Goal documents backfilled:', result.modifiedCount);
    console.log('Planning index verified.');
  } finally {
    await mongoose.disconnect();
  }
}

migrateMongoDatabase().catch((error: unknown) => {
  // Avoid exposing connection strings or credentials in error output.
  console.error('MongoDB migration failed.', error instanceof Error ? error.name : '');
  process.exitCode = 1;
});
