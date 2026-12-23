/* eslint-disable */
// Local development only: marks one user's email as verified.
// Usage (from the backend folder): node src/scripts/verify-user.js you@example.com
require('dotenv').config();
const mongoose = require('mongoose');

async function main() {
  const email = (process.argv[2] || '').trim().toLowerCase();
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || process.env.DB_NAME || 'SmartExpenseTrackerDB';

  if (!email) throw new Error('Usage: node verify-user.js you@example.com');
  if (!uri) throw new Error('MONGODB_URI is missing. Run this from the backend folder.');
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to run in production.');

  await mongoose.connect(uri, { dbName });
  const result = await mongoose.connection.db
    .collection('users')
    .updateOne(
      { normalizedEmail: email, isDeleted: false },
      { $set: { emailVerifiedAt: new Date() } },
    );

  if (!result.matchedCount) throw new Error(`No user "${email}" in database "${dbName}".`);
  console.log(`Verified ${email} in "${dbName}".`);

  const admins = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase());
  console.log(
    admins.includes(email)
      ? 'This email is in ADMIN_EMAILS. Restart the backend if you just added it, then log in again.'
      : `Now add ADMIN_EMAILS=${email} to .env, restart the backend and log in again.`,
  );
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());