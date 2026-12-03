import 'dotenv/config';
import * as sql from 'mssql';
import configuration from '../config/configuration';

/** Creates the database if it does not exist (migrations need an existing database). */
async function main() {
  const { db } = configuration();
  if (!/^[A-Za-z0-9_]+$/.test(db.database))
    throw new Error('DB_NAME may only contain letters, digits and underscores');
  const pool = await new sql.ConnectionPool({
    server: db.host,
    port: db.port,
    user: db.username,
    password: db.password,
    database: 'master',
    options: { encrypt: db.encrypt, trustServerCertificate: db.trustServerCertificate },
  }).connect();
  try {
    await pool
      .request()
      .query(`IF DB_ID(N'${db.database}') IS NULL CREATE DATABASE [${db.database}]`);
    console.log(`Database ${db.database} is ready.`);
  } finally {
    await pool.close();
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
