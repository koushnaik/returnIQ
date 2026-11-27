import pool from '../config/db.js';
import { fileURLToPath } from 'url';

export const seedCatalogue = async () => {
  console.log('🌱 Seeding participating companies and product catalogue...');
  try {
    // 1. Seed Companies
    const companies = [
      {
        company_name: 'Apple Inc.',
        registration_code: 'APPL-US-001',
        support_email: 'warranty-support@apple.com',
        support_phone: '+1-800-692-7753',
        logo_url: 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=128&q=80',
      },
      {
        company_name: 'Sony Electronics',
        registration_code: 'SONY-JP-002',
        support_email: 'service@sony.com',
        support_phone: '+1-800-222-7669',
        logo_url: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=128&q=80',
      },
      {
        company_name: 'Dell Technologies',
        registration_code: 'DELL-US-003',
        support_email: 'dell-returns@dell.com',
        support_phone: '+1-800-624-9896',
        logo_url: 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=128&q=80',
      },
      {
        company_name: 'Samsung Electronics',
        registration_code: 'SMSG-KR-004',
        support_email: 'care@samsung.com',
        support_phone: '+1-800-726-7864',
        logo_url: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=128&q=80',
      },
    ];

    const companyIdMap = {};

    for (const comp of companies) {
      const [existing] = await pool.execute('SELECT id FROM companies WHERE registration_code = ?', [
        comp.registration_code,
      ]);

      if (existing.length === 0) {
        const [res] = await pool.execute(
          'INSERT INTO companies (company_name, registration_code, support_email, support_phone, logo_url) VALUES (?, ?, ?, ?, ?)',
          [comp.company_name, comp.registration_code, comp.support_email, comp.support_phone, comp.logo_url]
        );
        companyIdMap[comp.company_name] = res.insertId;
        console.log(`✅ Seeded company: ${comp.company_name}`);
      } else {
        companyIdMap[comp.company_name] = existing[0].id;
      }
    }

    // 2. Associate staff@returniq.com (user_id) with Apple Inc.
    const [staffUsers] = await pool.execute("SELECT id FROM users WHERE email = 'staff@returniq.com'");
    if (staffUsers.length > 0 && companyIdMap['Apple Inc.']) {
      const staffUserId = staffUsers[0].id;
      const appleCompId = companyIdMap['Apple Inc.'];

      const [existingStaff] = await pool.execute('SELECT id FROM company_staff WHERE user_id = ?', [staffUserId]);
      if (existingStaff.length === 0) {
        await pool.execute(
          'INSERT INTO company_staff (user_id, company_id, department) VALUES (?, ?, ?)',
          [staffUserId, appleCompId, 'Warranty Claims & Repair Authorization']
        );
        console.log('✅ Associated staff@returniq.com with Apple Inc.');
      }
    }

    // 3. Seed Products Catalogue
    const products = [
      {
        company_name: 'Apple Inc.',
        model_name: 'MacBook Pro 16" M4 Max',
        model_number: 'MBP-M4-16-01',
        category: 'Laptops & Computers',
        description: 'Liquid Retina XDR display, M4 Max chip with 16-core CPU and 40-core GPU, 36GB Unified Memory.',
        default_warranty_months: 24,
        return_window_days: 14,
        image_url: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80',
      },
      {
        company_name: 'Apple Inc.',
        model_name: 'iPad Pro 13" M4 OLED',
        model_number: 'IPAD-M4-13-02',
        category: 'Tablets & E-Readers',
        description: 'Ultra Retina XDR OLED display, M4 chip, Apple Pencil Pro support, 256GB Storage.',
        default_warranty_months: 12,
        return_window_days: 14,
        image_url: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&q=80',
      },
      {
        company_name: 'Sony Electronics',
        model_name: 'Sony WH-1000XM5 Wireless Headphones',
        model_number: 'WH-1000XM5-BLK',
        category: 'Audio & Headphones',
        description: 'Industry-leading noise canceling with two processors and 8 microphones, 30-hour battery life.',
        default_warranty_months: 12,
        return_window_days: 30,
        image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80',
      },
      {
        company_name: 'Dell Technologies',
        model_name: 'Dell UltraSharp 32" 4K QD-OLED Monitor',
        model_number: 'U3224KB-4K',
        category: 'Monitors & Displays',
        description: '6K 6144 x 3456 IPS Black technology, built-in 4K webcam, Thunderbolt 4 140W PD connectivity.',
        default_warranty_months: 36,
        return_window_days: 30,
        image_url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600&q=80',
      },
      {
        company_name: 'Samsung Electronics',
        model_name: 'Samsung Galaxy S25 Ultra 512GB',
        model_number: 'SM-S938B-512',
        category: 'Smartphones',
        description: 'Titanium frame, 200MP quad-telephoto camera system, Snapdragon 8 Elite processor, S-Pen included.',
        default_warranty_months: 12,
        return_window_days: 15,
        image_url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&q=80',
      },
    ];

    for (const prod of products) {
      const companyId = companyIdMap[prod.company_name];
      if (!companyId) continue;

      const [existingProd] = await pool.execute('SELECT id FROM products WHERE model_number = ?', [prod.model_number]);
      if (existingProd.length === 0) {
        await pool.execute(
          'INSERT INTO products (company_id, model_name, model_number, category, description, default_warranty_months, return_window_days, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [
            companyId,
            prod.model_name,
            prod.model_number,
            prod.category,
            prod.description,
            prod.default_warranty_months,
            prod.return_window_days,
            prod.image_url,
          ]
        );
        console.log(`✅ Seeded product: ${prod.model_name} (${prod.model_number})`);
      }
    }

    console.log('🎉 Catalogue seeding complete.');
    return true;
  } catch (error) {
    console.error('❌ Catalogue seeding failed:', error.message);
    throw error;
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seedCatalogue()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
