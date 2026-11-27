import pool from '../config/db.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';

export const registerProduct = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      product_id,
      serial_number,
      order_id,
      purchase_date,
      delivery_date,
      // Enhanced Purchase Details
      purchase_platform,
      invoice_number,
      purchase_price,
      payment_method,
      // Custom / Unlisted Product Details
      is_custom_product,
      custom_brand_name,
      custom_model_name,
      custom_category,
      custom_warranty_months,
      // Seller Details
      seller_id,
      seller_name,
      seller_type,
      seller_email,
      seller_phone,
      seller_address,
      seller_gstin,
      seller_website,
    } = req.body;

    const isCustom = is_custom_product === true || is_custom_product === 'true' || product_id === 'custom' || product_id === 'other';

    // 1. Validate required fields
    if (!serial_number || !order_id || !purchase_date) {
      return res.status(400).json({
        success: false,
        message: 'Serial number, order ID, and purchase date are required',
      });
    }

    if (!isCustom && !product_id) {
      return res.status(400).json({
        success: false,
        message: 'Please select a product from the catalogue or specify an unlisted product',
      });
    }

    if (isCustom && (!custom_brand_name || !custom_model_name)) {
      return res.status(400).json({
        success: false,
        message: 'Brand name and product model name are required for custom unlisted registrations',
      });
    }

    const trimmedSerial = serial_number.trim().toUpperCase();
    const trimmedOrderId = order_id.trim();

    // 2. Resolve Product & Warranty Terms
    let resolvedProductId = null;
    let warrantyMonths = 12;

    if (!isCustom) {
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

      resolvedProductId = products[0].id;
      warrantyMonths = products[0].default_warranty_months;
    } else {
      // Find generic placeholder product for unlisted items
      const [genericProducts] = await pool.execute(
        `SELECT p.id FROM products p 
         JOIN companies c ON p.company_id = c.id 
         WHERE c.registration_code = 'GENERIC-OTHER' LIMIT 1`
      );

      if (genericProducts.length > 0) {
        resolvedProductId = genericProducts[0].id;
      } else {
        // Fallback to first product in DB if generic product missing
        const [anyProd] = await pool.execute('SELECT id FROM products LIMIT 1');
        resolvedProductId = anyProd[0].id;
      }
      warrantyMonths = custom_warranty_months ? Number(custom_warranty_months) : 12;
    }

    // 3. Enforce Unique Serial Number Rule per product catalogue entry
    const [duplicateCheck] = await pool.execute(
      'SELECT id FROM product_registrations WHERE product_id = ? AND serial_number = ?',
      [resolvedProductId, trimmedSerial]
    );

    if (duplicateCheck.length > 0) {
      return res.status(409).json({
        success: false,
        message: `This product serial number (${trimmedSerial}) is already registered in ReturnIQ. Duplicate registration is prevented.`,
      });
    }

    // 4. Resolve or Create Purchase Seller
    let resolvedSellerId = seller_id ? Number(seller_id) : null;

    if (!resolvedSellerId && seller_name && seller_name.trim()) {
      const cleanSellerName = seller_name.trim();
      const [existingSellers] = await pool.execute(
        'SELECT id FROM purchase_sellers WHERE LOWER(seller_name) = LOWER(?) LIMIT 1',
        [cleanSellerName]
      );

      if (existingSellers.length > 0) {
        resolvedSellerId = existingSellers[0].id;
      } else {
        const [insertSeller] = await pool.execute(
          `INSERT INTO purchase_sellers (
            seller_name, seller_type, platform_name, business_email, 
            contact_number, business_address, gstin, website_url, is_verified
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, FALSE)`,
          [
            cleanSellerName,
            seller_type || 'other',
            purchase_platform || 'Other',
            seller_email || null,
            seller_phone || null,
            seller_address || null,
            seller_gstin || null,
            seller_website || null,
          ]
        );
        resolvedSellerId = insertSeller.insertId;
      }
    }

    // 5. Handle Invoice Proof (Cloudinary Stream or Provided URL)
    let invoiceUrl = '';
    let invoicePublicId = '';

    if (req.file) {
      const uploadResult = await uploadBufferToCloudinary(req.file.buffer, {
        folder: 'returniq/invoices',
      });
      invoiceUrl = uploadResult.secure_url;
      invoicePublicId = uploadResult.public_id;
    } else if (req.body.invoice_url) {
      invoiceUrl = req.body.invoice_url;
      invoicePublicId = req.body.invoice_public_id || 'manual_invoice_ref';
    } else {
      return res.status(400).json({
        success: false,
        message: 'Purchase invoice document (PDF, PNG, JPEG) is mandatory for warranty registration',
      });
    }

    // 6. Calculate Warranty Dates
    const startDate = delivery_date ? delivery_date : purchase_date;

    const [dateCalc] = await pool.execute(
      'SELECT DATE(?) as start_date, DATE_ADD(DATE(?), INTERVAL ? MONTH) as end_date',
      [startDate, purchase_date, warrantyMonths]
    );

    const warrantyStartDate = dateCalc[0].start_date;
    const warrantyEndDate = dateCalc[0].end_date;

    // 7. Insert Registration Record into MySQL
    const [insertResult] = await pool.execute(
      `INSERT INTO product_registrations (
        user_id, product_id, serial_number, order_id, purchase_platform, invoice_number,
        purchase_price, payment_method, seller_id, is_custom_product, custom_brand_name,
        custom_model_name, custom_category, purchase_date, delivery_date,
        invoice_url, invoice_public_id, warranty_start_date, warranty_end_date,
        verification_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_verification')`,
      [
        userId,
        resolvedProductId,
        trimmedSerial,
        trimmedOrderId,
        purchase_platform || null,
        invoice_number || null,
        purchase_price ? Number(purchase_price) : null,
        payment_method || null,
        resolvedSellerId,
        isCustom ? 1 : 0,
        isCustom ? custom_brand_name.trim() : null,
        isCustom ? custom_model_name.trim() : null,
        isCustom ? (custom_category || 'General / Other') : null,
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
        c.company_name, c.is_verified as is_company_verified,
        s.seller_name, s.seller_type, s.platform_name as seller_platform,
        s.business_email as seller_email, s.contact_number as seller_phone
      FROM product_registrations r
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON p.company_id = c.id
      LEFT JOIN purchase_sellers s ON r.seller_id = s.id
      WHERE r.id = ?`,
      [registrationId]
    );

    const item = saved[0];
    const daysRemaining = Number(item.days_remaining);

    let warrantyStatus = 'ACTIVE';
    if (daysRemaining < 0) warrantyStatus = 'EXPIRED';
    else if (daysRemaining <= 30) warrantyStatus = 'EXPIRING_SOON';

    const displayName = item.is_custom_product ? item.custom_model_name : item.model_name;
    const displayCompany = item.is_custom_product ? item.custom_brand_name : item.company_name;

    res.status(201).json({
      success: true,
      message: 'Product successfully registered. Warranty ledger created in pending verification state.',
      data: {
        registration_id: item.id,
        product_name: displayName,
        company_name: displayCompany,
        serial_number: item.serial_number,
        order_id: item.order_id,
        purchase_platform: item.purchase_platform,
        invoice_number: item.invoice_number,
        purchase_price: item.purchase_price,
        seller_name: item.seller_name,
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
        r.purchase_platform, r.invoice_number, r.purchase_price, r.payment_method,
        r.seller_id, r.is_custom_product, r.custom_brand_name, r.custom_model_name, r.custom_category,
        r.purchase_date, r.delivery_date, r.invoice_url, r.invoice_public_id,
        r.warranty_start_date, r.warranty_end_date, r.verification_status,
        r.verification_notes, r.created_at,
        p.model_name, p.model_number, p.category, p.description as product_description,
        p.image_url as product_image, p.default_warranty_months, p.return_window_days,
        c.id as company_id, c.company_name, c.logo_url as company_logo, c.support_email, c.support_phone,
        c.is_verified as is_company_verified, c.website_url as company_website, c.warranty_portal_url as company_warranty_portal,
        c.service_center_info, c.warranty_terms,
        s.seller_name, s.seller_type, s.platform_name as seller_platform,
        s.business_email as seller_email, s.contact_number as seller_phone,
        s.business_address as seller_address, s.gstin as seller_gstin, s.website_url as seller_website,
        DATEDIFF(r.warranty_end_date, CURRENT_DATE) as days_remaining,
        DATEDIFF(CURRENT_DATE, r.purchase_date) as days_since_purchase
      FROM product_registrations r
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON p.company_id = c.id
      LEFT JOIN purchase_sellers s ON r.seller_id = s.id
      WHERE r.user_id = ?
    `;
    const params = [userId];

    if (search) {
      query += ` AND (p.model_name LIKE ? OR r.custom_model_name LIKE ? OR r.serial_number LIKE ? OR r.order_id LIKE ? OR c.company_name LIKE ? OR r.custom_brand_name LIKE ? OR s.seller_name LIKE ?)`;
      const searchPattern = `%${search.trim()}%`;
      params.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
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

      const displayName = r.is_custom_product && r.custom_model_name ? r.custom_model_name : r.model_name;
      const displayBrand = r.is_custom_product && r.custom_brand_name ? r.custom_brand_name : r.company_name;
      const displayCategory = r.is_custom_product && r.custom_category ? r.custom_category : r.category;

      return {
        ...r,
        model_name: displayName,
        company_name: displayBrand,
        category: displayCategory,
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
        c.is_verified as is_company_verified, c.website_url as company_website, c.warranty_portal_url as company_warranty_portal,
        c.service_center_info, c.warranty_terms,
        s.seller_name, s.seller_type, s.platform_name as seller_platform,
        s.business_email as seller_email, s.contact_number as seller_phone,
        s.business_address as seller_address, s.gstin as seller_gstin, s.website_url as seller_website,
        u.full_name as customer_name, u.email as customer_email, u.phone_number as customer_phone,
        DATEDIFF(r.warranty_end_date, CURRENT_DATE) as days_remaining,
        DATEDIFF(CURRENT_DATE, r.purchase_date) as days_since_purchase
      FROM product_registrations r
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON p.company_id = c.id
      JOIN users u ON r.user_id = u.id
      LEFT JOIN purchase_sellers s ON r.seller_id = s.id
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

    // Fetch existing claims history for this registration
    const [claims] = await pool.execute(
      `SELECT id, claim_number, defect_category, defect_title, status, submitted_at, resolution_type, resolution_date
       FROM warranty_claims WHERE registration_id = ? ORDER BY submitted_at DESC`,
      [regId]
    );

    const daysRemaining = Number(reg.days_remaining);
    let warrantyStatus = 'ACTIVE';
    if (reg.verification_status === 'flagged') warrantyStatus = 'FLAGGED';
    else if (daysRemaining < 0) warrantyStatus = 'EXPIRED';
    else if (daysRemaining <= 30) warrantyStatus = 'EXPIRING_SOON';

    const displayName = reg.is_custom_product && reg.custom_model_name ? reg.custom_model_name : reg.model_name;
    const displayBrand = reg.is_custom_product && reg.custom_brand_name ? reg.custom_brand_name : reg.company_name;
    const displayCategory = reg.is_custom_product && reg.custom_category ? reg.custom_category : reg.category;

    res.json({
      success: true,
      data: {
        ...reg,
        model_name: displayName,
        company_name: displayBrand,
        category: displayCategory,
        days_remaining: daysRemaining,
        warranty_status: warrantyStatus,
        can_claim_warranty: daysRemaining >= 0 && reg.verification_status !== 'flagged',
        claims_history: claims || [],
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
        r.purchase_platform, r.invoice_number, r.purchase_price, r.payment_method,
        r.seller_id, r.is_custom_product, r.custom_brand_name, r.custom_model_name, r.custom_category,
        r.purchase_date, r.delivery_date, r.invoice_url,
        r.warranty_start_date, r.warranty_end_date, r.verification_status,
        r.verification_notes, r.created_at,
        p.model_name, p.model_number, p.category, p.description as product_description,
        p.image_url as product_image,
        c.id as company_id, c.company_name, c.logo_url as company_logo, c.is_verified as is_company_verified,
        s.seller_name, s.platform_name as seller_platform,
        u.full_name as customer_name, u.email as customer_email, u.phone_number as customer_phone,
        DATEDIFF(r.warranty_end_date, CURRENT_DATE) as days_remaining
      FROM product_registrations r
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON p.company_id = c.id
      JOIN users u ON r.user_id = u.id
      LEFT JOIN purchase_sellers s ON r.seller_id = s.id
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

      const displayName = r.is_custom_product && r.custom_model_name ? r.custom_model_name : r.model_name;
      const displayBrand = r.is_custom_product && r.custom_brand_name ? r.custom_brand_name : r.company_name;

      return {
        ...r,
        model_name: displayName,
        company_name: displayBrand,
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
