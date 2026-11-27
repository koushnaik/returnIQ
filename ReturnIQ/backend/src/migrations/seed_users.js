import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { fileURLToPath } from 'url';

export const seedDefaultUsers = async () => {
  console.log('🌱 Seeding initial demonstration role accounts...');
  try {
    const testAccounts = [
      {
        full_name: 'ReturnIQ Administrator',
        email: 'admin@returniq.com',
        phone_number: '+1-800-555-0199',
        password: 'AdminPassword123!',
        role: 'admin',
      },
      {
        full_name: 'Nexus Tech Staff Agent',
        email: 'staff@returniq.com',
        phone_number: '+1-800-555-0144',
        password: 'StaffPassword123!',
        role: 'company_staff',
      },
    ];

    for (const acc of testAccounts) {
      const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [acc.email]);
      if (existing.length === 0) {
        const hash = await bcrypt.hash(acc.password, 10);
        await pool.execute(
          'INSERT INTO users (full_name, email, phone_number, password_hash, role) VALUES (?, ?, ?, ?, ?)',
          [acc.full_name, acc.email, acc.phone_number, hash, acc.role]
        );
        console.log(`✅ Seeded account: ${acc.email} (${acc.role})`);
      } else {
        console.log(`ℹ️ Account already exists: ${acc.email} (${acc.role})`);
      }
    }
    console.log('🎉 Seed operation complete.');
    return true;
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    throw error;
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seedDefaultUsers()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
