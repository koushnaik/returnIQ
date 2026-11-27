import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const runMigrations = async () => {
  console.log('🔄 Running database migrations on returniq...');
  try {
    const migrationFiles = [
      '001_create_users_table.sql',
      '002_create_catalogue_and_registrations.sql',
      '003_create_warranty_claims_and_evidence.sql',
      '004_create_returns_and_escalations.sql',
      '005_universal_registration_and_sellers.sql',
    ];

    for (const file of migrationFiles) {
      const filePath = path.join(__dirname, file);
      if (fs.existsSync(filePath)) {
        console.log(`Executing migration: ${file}...`);
        const sql = fs.readFileSync(filePath, 'utf8');
        const statements = sql
          .split(';')
          .map((s) => s.trim())
          .filter((s) => s.length > 0);

        for (const stmt of statements) {
          await pool.query(stmt);
        }
        console.log(`✅ Successfully executed: ${file}`);
      }
    }
    console.log('🎉 All migrations applied successfully.');
    return true;
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    throw error;
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMigrations()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
