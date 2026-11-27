import pool from '../config/db.js';
import bcrypt from 'bcryptjs';
import cloudinary from '../config/cloudinary.js';

export const resetDemoData = async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    // 1. Audit current counts before deletion
    const [[{ esc_count }]] = await connection.execute('SELECT COUNT(*) as esc_count FROM dispute_escalations');
    const [[{ ret_count }]] = await connection.execute('SELECT COUNT(*) as ret_count FROM return_requests');
    const [[{ clm_count }]] = await connection.execute('SELECT COUNT(*) as clm_count FROM warranty_claims');
    const [[{ reg_count }]] = await connection.execute('SELECT COUNT(*) as reg_count FROM product_registrations');
    const [[{ cust_count }]] = await connection.execute("SELECT COUNT(*) as cust_count FROM users WHERE role = 'customer'");

    const [[{ comp_count }]] = await connection.execute('SELECT COUNT(*) as comp_count FROM companies');
    const [[{ prod_count }]] = await connection.execute('SELECT COUNT(*) as prod_count FROM products');
    const [[{ staff_count }]] = await connection.execute("SELECT COUNT(*) as staff_count FROM users WHERE role = 'company_staff'");
    const [[{ admin_count }]] = await connection.execute("SELECT COUNT(*) as admin_count FROM users WHERE role = 'admin'");

    // 2. Delete transactional and demo records in foreign-key safe order
    await connection.execute('DELETE FROM dispute_escalations');
    await connection.execute('DELETE FROM return_messages');
    await connection.execute('DELETE FROM return_status_history');
    await connection.execute('DELETE FROM return_requests');
    await connection.execute('DELETE FROM claim_messages');
    await connection.execute('DELETE FROM claim_status_history');
    await connection.execute('DELETE FROM claim_evidences');
    await connection.execute('DELETE FROM warranty_claims');
    await connection.execute('DELETE FROM product_registrations');
    await connection.execute("DELETE FROM users WHERE role = 'customer'");

    // 3. Re-seed default baseline demo customer account
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('Password123!', salt);
    await connection.execute(
      `INSERT INTO users (full_name, email, phone_number, password_hash, role, is_active)
       VALUES ('Test Customer', 'test.customer@example.com', '+1-555-0100', ?, 'customer', 1)`,
      [passwordHash]
    );

    await connection.commit();

    // 4. Safe Cloudinary cleanup of demo files (best-effort, non-blocking)
    try {
      if (cloudinary.api && typeof cloudinary.api.delete_resources_by_prefix === 'function') {
        await Promise.allSettled([
          cloudinary.api.delete_resources_by_prefix('returniq/claims/demo_'),
          cloudinary.api.delete_resources_by_prefix('returniq/returns/demo_'),
        ]);
      }
    } catch (cErr) {
      console.warn('Notice: Cloudinary demo assets cleanup skipped:', cErr.message);
    }

    res.json({
      success: true,
      message: 'Demo transaction data safely reset. Companies, catalogue products, and staff accounts preserved.',
      data: {
        deleted: {
          dispute_escalations: esc_count,
          return_requests: ret_count,
          warranty_claims: clm_count,
          product_registrations: reg_count,
          customer_accounts: cust_count,
        },
        preserved: {
          companies: comp_count,
          catalogue_products: prod_count,
          company_staff_accounts: staff_count,
          admin_accounts: admin_count,
        },
        baseline_customer_seeded: {
          email: 'test.customer@example.com',
          role: 'customer',
        },
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error('Error during demo data reset:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset demo data: ' + error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};
