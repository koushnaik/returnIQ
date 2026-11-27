import pool from '../config/db.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';

export const registerProduct = async (req, res) => {
  try {
    const userId = req.user.id;
    const { product_id, serial_number, order_id, purchase_date, delivery_date } = req.body;

    // 1. Validate required fields
    if (!product_id || !serial_number || !order_id || !purchase_date) {
      return res.status(400).json({
        success: false,
        message: 'Product ID, serial number, order ID, and purchase date are required',
      });
    }

    const trimmedSerial = serial_number.trim().toUpperCase();
    const trimmedOrderId = order_id.trim();

    // 2. Validate product existence & retrieve warranty terms
    const [products] = await pool.execute(
      'SELECT id, model_name, default_warranty_months, return_window_days FROM products WHERE id = ?',
      [Number(product_id)]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'The selected product was not found in the catalogue',
      });
    }

    const product = products[0];

    // 3. Enforce Unique Serial Number Rule
    const [duplicateCheck] = await pool.execute(
      'SELECT id FROM product_registrations WHERE product_id = ? AND serial_number = ?',
      [product.id, trimmedSerial]
    );

    if (duplicateCheck.length > 0) {
      return res.status(409).json({
        success: false,
        message: `This product serial number (${trimmedSerial}) is already registered in ReturnIQ. Duplicate registration is prevented.`,
      });
    }

    // 4. Handle Invoice Proof (Cloudinary Stream or Provided URL)
    let invoiceUrl = '';
    let invoicePublicId = '';

    if (req.file) {
      // Direct file stream to Cloudinary
      const uploadResult = await uploadBufferToCloudinary(req.file.buffer, {
        folder: 'returniq/invoices',
      });
      invoiceUrl = uploadResult.secure_url;
      invoicePublicId = uploadResult.public_id;
    } else if (req.body.invoice_url) {
      // Direct URL provided (for programmatic/automated testing)
      invoiceUrl = req.body.invoice_url;
      invoicePublicId = req.body.invoice_public_id || 'manual_invoice_ref';
    } else {
      return res.status(400).json({
        success: false,
        message: 'Purchase invoice document (PDF, PNG, JPEG) is mandatory for warranty registration',
      });
    }

    // 5. Calculate Warranty Dates
    // Warranty starts on delivery_date (if provided) or purchase_date
    const startDate = delivery_date ? delivery_date : purchase_date;

    const [dateCalc] = await pool.execute(
      'SELECT DATE(?) as start_date, DATE_ADD(DATE(?), INTERVAL ? MONTH) as end_date',
      [startDate, purchase_date, product.default_warranty_months]
    );

    const warrantyStartDate = dateCalc[0].start_date;
    const warrantyEndDate = dateCalc[0].end_date;

    // 6. Insert Registration Record into MySQL
    const [insertResult] = await pool.execute(
      `INSERT INTO product_registrations (
        user_id, product_id, serial_number, order_id, purchase_date, delivery_date,
        invoice_url, invoice_public_id, warranty_start_date, warranty_end_date,
        verification_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_verification')`,
      [
        userId,
        product.id,
        trimmedSerial,
        trimmedOrderId,
        purchase_date,
        delivery_date || null,
        invoiceUrl,
        invoicePublicId,
        warrantyStartDate,
        warrantyEndDate,
      ]
    );

    const registrationId = insertResult.insertId;

    // Query back enriched record
    const [saved] = await pool.execute(
      `SELECT 
        r.*,
        DATEDIFF(r.warranty_end_date, CURRENT_DATE) as days_remaining,
        p.model_name, p.model_number, p.category,
        c.company_name
      FROM product_registrations r
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON p.company_id = c.id
      WHERE r.id = ?`,
      [registrationId]
    );

    const item = saved[0];
    const daysRemaining = Number(item.days_remaining);

    let warrantyStatus = 'ACTIVE';
    if (daysRemaining < 0) warrantyStatus = 'EXPIRED';
    else if (daysRemaining <= 30) warrantyStatus = 'EXPIRING_SOON';

    res.status(201).json({
      success: true,
      message: 'Product successfully registered. Warranty ledger created in pending verification state.',
      data: {
        registration_id: item.id,
        product_name: item.model_name,
        company_name: item.company_name,
        serial_number: item.serial_number,
        order_id: item.order_id,
        purchase_date: item.purchase_date,
        warranty_start_date: item.warranty_start_date,
        warranty_end_date: item.warranty_end_date,
        days_remaining: daysRemaining,
        warranty_status: warrantyStatus,
        verification_status: item.verification_status,
        invoice_url: item.invoice_url,
      },
    });
  } catch (error) {
    console.error('Error registering product:', error);
    res.status(500).json({ success: false, message: 'Failed to complete product registration' });
  }
};

export const getMyRegistrations = async (req, res) => {
  try {
    const userId = req.user.id;
    const { search, status } = req.query;

    let query = `
      SELECT 
        r.id, r.user_id, r.product_id, r.serial_number, r.order_id,
        r.purchase_date, r.delivery_date, r.invoice_url, r.invoice_public_id,
        r.warranty_start_date, r.warranty_end_date, r.verification_status,
        r.verification_notes, r.created_at,
        p.model_name, p.model_number, p.category, p.description as product_description,
        p.image_url as product_image, p.default_warranty_months, p.return_window_days,
        c.id as company_id, c.company_name, c.logo_url as company_logo, c.support_email, c.support_phone,
        DATEDIFF(r.warranty_end_date, CURRENT_DATE) as days_remaining,
        DATEDIFF(CURRENT_DATE, r.purchase_date) as days_since_purchase
      FROM product_registrations r
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON p.company_id = c.id
      WHERE r.user_id = ?
    `;
    const params = [userId];

    if (search) {
      query += ` AND (p.model_name LIKE ? OR r.serial_number LIKE ? OR r.order_id LIKE ? OR c.company_name LIKE ?)`;
      const searchPattern = `%${search.trim()}%`;
      params.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }

    query += ` ORDER BY r.created_at DESC`;

    const [rows] = await pool.execute(query, params);

    // Compute dynamic warranty status for each registration
    const formatted = rows.map((r) => {
      const daysRemaining = Number(r.days_remaining);
      const daysSincePurchase = Number(r.days_since_purchase);

      let warrantyStatus = 'ACTIVE';
      if (r.verification_status === 'flagged') {
        warrantyStatus = 'FLAGGED';
      } else if (daysRemaining < 0) {
        warrantyStatus = 'EXPIRED';
      } else if (daysRemaining <= 30) {
        warrantyStatus = 'EXPIRING_SOON';
      }

      const isReturnEligible = daysSincePurchase <= r.return_window_days;
      const canClaimWarranty = daysRemaining >= 0 && r.verification_status !== 'flagged';

      return {
        ...r,
        days_remaining: daysRemaining,
        days_since_purchase: daysSincePurchase,
        warranty_status: warrantyStatus,
        is_return_eligible: isReturnEligible,
        can_claim_warranty: canClaimWarranty,
      };
    });

    // Optional status filter
    let filtered = formatted;
    if (status && status !== 'ALL') {
      filtered = formatted.filter((item) => {
        if (status === 'ACTIVE') return item.warranty_status === 'ACTIVE';
        if (status === 'EXPIRING_SOON') return item.warranty_status === 'EXPIRING_SOON';
        if (status === 'EXPIRED') return item.warranty_status === 'EXPIRED';
        if (status === 'PENDING') return item.verification_status === 'pending_verification';
        if (status === 'FLAGGED') return item.verification_status === 'flagged';
        return true;
      });
    }

    res.json({
      success: true,
      message: 'Registrations retrieved successfully',
      data: filtered,
    });
  } catch (error) {
    console.error('Error fetching user registrations:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve your registrations' });
  }
};

export const getRegistrationById = async (req, res) => {
  try {
    const regId = Number(req.params.id);

    const [rows] = await pool.execute(
      `SELECT 
        r.*,
        p.model_name, p.model_number, p.category, p.description as product_description,
        p.image_url as product_image, p.default_warranty_months, p.return_window_days,
        c.id as company_id, c.company_name, c.logo_url as company_logo, c.support_email, c.support_phone,
        u.full_name as customer_name, u.email as customer_email, u.phone_number as customer_phone,
        DATEDIFF(r.warranty_end_date, CURRENT_DATE) as days_remaining,
        DATEDIFF(CURRENT_DATE, r.purchase_date) as days_since_purchase
      FROM product_registrations r
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON p.company_id = c.id
      JOIN users u ON r.user_id = u.id
      WHERE r.id = ?`,
      [regId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Registration record not found' });
    }

    const reg = rows[0];

    // Access control: Customer can only view their own registration
    if (req.user.role === 'customer' && reg.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to view this registration',
      });
    }

    // Company staff can only view registrations for their company's products
    if (req.user.role === 'company_staff') {
      const [staffCheck] = await pool.execute(
        'SELECT company_id FROM company_staff WHERE user_id = ?',
        [req.user.id]
      );
      if (staffCheck.length === 0 || staffCheck[0].company_id !== reg.company_id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You do not have authorization to view registrations for this company',
        });
      }
    }

    const daysRemaining = Number(reg.days_remaining);
    let warrantyStatus = 'ACTIVE';
    if (reg.verification_status === 'flagged') warrantyStatus = 'FLAGGED';
    else if (daysRemaining < 0) warrantyStatus = 'EXPIRED';
    else if (daysRemaining <= 30) warrantyStatus = 'EXPIRING_SOON';

    res.json({
      success: true,
      data: {
        ...reg,
        days_remaining: daysRemaining,
        warranty_status: warrantyStatus,
        can_claim_warranty: daysRemaining >= 0 && reg.verification_status !== 'flagged',
      },
    });
  } catch (error) {
    console.error('Error fetching registration detail:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve registration details' });
  }
};

export const getAllRegistrations = async (req, res) => {
  try {
    const { status, search, company_id } = req.query;

    let query = `
      SELECT 
        r.id, r.user_id, r.product_id, r.serial_number, r.order_id,
        r.purchase_date, r.delivery_date, r.invoice_url,
        r.warranty_start_date, r.warranty_end_date, r.verification_status,
        r.verification_notes, r.created_at,
        p.model_name, p.model_number, p.category, p.description as product_description,
        p.image_url as product_image,
        c.id as company_id, c.company_name, c.logo_url as company_logo,
        u.full_name as customer_name, u.email as customer_email, u.phone_number as customer_phone,
        DATEDIFF(r.warranty_end_date, CURRENT_DATE) as days_remaining
      FROM product_registrations r
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON p.company_id = c.id
      JOIN users u ON r.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    // Role-based boundary: Company staff only see their company's registrations
    if (req.user.role === 'company_staff') {
      const [staffCheck] = await pool.execute(
        'SELECT company_id FROM company_staff WHERE user_id = ?',
        [req.user.id]
      );
      if (staffCheck.length === 0) {
        return res.json({ success: true, data: [] });
      }
      query += ` AND c.id = ?`;
      params.push(staffCheck[0].company_id);
    } else if (company_id && company_id !== 'ALL') {
      query += ` AND c.id = ?`;
      params.push(Number(company_id));
    }

    if (status) {
      query += ` AND r.verification_status = ?`;
      params.push(status);
    }

    if (search) {
      query += ` AND (p.model_name LIKE ? OR r.serial_number LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)`;
      const searchPattern = `%${search.trim()}%`;
      params.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }

    query += ` ORDER BY r.created_at DESC`;

    const [rows] = await pool.execute(query, params);

    const formatted = rows.map((r) => {
      const daysRemaining = Number(r.days_remaining);
      let warrantyStatus = 'ACTIVE';
      if (r.verification_status === 'flagged') warrantyStatus = 'FLAGGED';
      else if (daysRemaining < 0) warrantyStatus = 'EXPIRED';
      else if (daysRemaining <= 30) warrantyStatus = 'EXPIRING_SOON';

      return {
        ...r,
        days_remaining: daysRemaining,
        warranty_status: warrantyStatus,
      };
    });

    res.json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error('Error fetching all registrations:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve registrations' });
  }
};

export const verifyRegistration = async (req, res) => {
  try {
    const regId = Number(req.params.id);
    const { status, notes } = req.body;

    if (!status || !['verified', 'flagged', 'pending_verification'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be 'verified', 'flagged', or 'pending_verification'",
      });
    }

    // Check registration existence and company ownership for staff
    const [regs] = await pool.execute(
      `SELECT r.id, p.company_id FROM product_registrations r JOIN products p ON r.product_id = p.id WHERE r.id = ?`,
      [regId]
    );

    if (regs.length === 0) {
      return res.status(404).json({ success: false, message: 'Registration record not found' });
    }

    if (req.user.role === 'company_staff') {
      const [staffCheck] = await pool.execute(
        'SELECT company_id FROM company_staff WHERE user_id = ?',
        [req.user.id]
      );
      if (staffCheck.length === 0 || staffCheck[0].company_id !== regs[0].company_id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot modify registrations outside your assigned company',
        });
      }
    }

    await pool.execute(
      `UPDATE product_registrations SET 
        verification_status = ?,
        verification_notes = ?,
        verified_by = ?,
        verified_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
      [status, notes ? notes.trim() : null, req.user.id, regId]
    );

    res.json({
      success: true,
      message: `Registration marked as ${status}`,
      data: {
        registration_id: regId,
        verification_status: status,
        verification_notes: notes || null,
        verified_by: req.user.id,
      },
    });
  } catch (error) {
    console.error('Error verifying registration:', error);
    res.status(500).json({ success: false, message: 'Failed to update registration status' });
  }
};
