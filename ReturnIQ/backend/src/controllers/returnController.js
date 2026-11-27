import pool from '../config/db.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';

// 1. Get eligible product registrations for return request (Customer)
export const getReturnEligibleRegistrations = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.execute(
      `SELECT 
        r.id, r.product_id, r.serial_number, r.order_id, r.purchase_date, r.delivery_date,
        r.warranty_start_date, r.warranty_end_date, r.verification_status,
        p.model_name, p.model_number, p.category, p.image_url as product_image,
        p.return_window_days,
        c.id as company_id, c.company_name, c.logo_url as company_logo,
        DATEDIFF(CURRENT_DATE, COALESCE(r.delivery_date, r.purchase_date)) as days_elapsed,
        (
          SELECT id FROM return_requests ret 
          WHERE ret.registration_id = r.id AND ret.status NOT IN ('cancelled', 'rejected')
          LIMIT 1
        ) as active_return_id
      FROM product_registrations r
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON p.company_id = c.id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC`,
      [userId]
    );

    const enriched = rows.map((r) => {
      const daysElapsed = Number(r.days_elapsed);
      const returnWindow = Number(r.return_window_days || 30);
      const daysRemainingInWindow = returnWindow - daysElapsed;
      const isWindowExpired = daysRemainingInWindow < 0;
      const hasActiveReturn = !!r.active_return_id;
      const isFlagged = r.verification_status === 'flagged';

      let isEligible = !isWindowExpired && !hasActiveReturn && !isFlagged;
      let ineligibilityReason = null;

      if (hasActiveReturn) {
        ineligibilityReason = 'An active return request is already open for this product.';
      } else if (isFlagged) {
        ineligibilityReason = 'This registration is flagged by audit and cannot request automated returns.';
      } else if (isWindowExpired) {
        ineligibilityReason = `Return window (${returnWindow} days) expired ${Math.abs(daysRemainingInWindow)} days ago.`;
      }

      return {
        ...r,
        days_elapsed: daysElapsed,
        return_window_days: returnWindow,
        days_remaining_in_window: Math.max(0, daysRemainingInWindow),
        is_eligible_for_return: isEligible,
        ineligibility_reason: ineligibilityReason,
      };
    });

    res.json({
      success: true,
      message: 'Return eligible registrations retrieved',
      data: enriched,
    });
  } catch (error) {
    console.error('Error fetching return eligible registrations:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve eligible registrations' });
  }
};

// 2. Request a return (Customer)
export const requestReturn = async (req, res) => {
  let connection;
  try {
    const userId = req.user.id;
    const { registration_id, return_reason, detailed_explanation, item_condition } = req.body;

    if (!registration_id || !return_reason || !item_condition) {
      return res.status(400).json({
        success: false,
        message: 'Registration ID, return reason, and item condition are required.',
      });
    }

    const validConditions = ['unopened', 'like_new', 'opened_defective', 'damaged'];
    if (!validConditions.includes(item_condition)) {
      return res.status(400).json({
        success: false,
        message: `Invalid item condition. Allowed: ${validConditions.join(', ')}`,
      });
    }

    // Fetch registration and product details
    const [regs] = await pool.execute(
      `SELECT 
        r.*,
        p.company_id, p.model_name, p.return_window_days,
        DATEDIFF(CURRENT_DATE, COALESCE(r.delivery_date, r.purchase_date)) as days_elapsed
      FROM product_registrations r
      JOIN products p ON r.product_id = p.id
      WHERE r.id = ?`,
      [Number(registration_id)]
    );

    if (regs.length === 0) {
      return res.status(404).json({ success: false, message: 'Registration record not found' });
    }

    const reg = regs[0];

    // Ownership check
    if (req.user.role === 'customer' && reg.user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only request returns for your own registered products.',
      });
    }

    // Flagged registration check
    if (reg.verification_status === 'flagged') {
      return res.status(400).json({
        success: false,
        message: 'Registration flagged: Cannot submit returns for flagged registrations.',
      });
    }

    // Return window validity check
    const daysElapsed = Number(reg.days_elapsed);
    const returnWindow = Number(reg.return_window_days || 30);
    if (daysElapsed > returnWindow) {
      return res.status(400).json({
        success: false,
        message: `Return window expired. Product return policy allows returns within ${returnWindow} days of purchase/delivery (elapsed: ${daysElapsed} days). Consider filing a warranty claim instead.`,
      });
    }

    // Prevent duplicate active return requests
    const [existing] = await pool.execute(
      `SELECT id, return_number, status FROM return_requests 
       WHERE registration_id = ? AND status NOT IN ('cancelled', 'rejected')
       LIMIT 1`,
      [Number(registration_id)]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `An active return request (${existing[0].return_number}) already exists with status "${existing[0].status}".`,
      });
    }

    // Handle optional photo upload
    let photoUrl = null;
    let photoPublicId = null;

    if (req.file) {
      try {
        const uploadResult = await uploadBufferToCloudinary(
          req.file.buffer,
          'returniq/returns',
          'image'
        );
        photoUrl = uploadResult.secure_url;
        photoPublicId = uploadResult.public_id;
      } catch (uploadErr) {
        console.error('Cloudinary photo upload error:', uploadErr);
        return res.status(500).json({
          success: false,
          message: 'Failed to upload supporting return photograph to cloud storage.',
        });
      }
    }

    // Generate unique tracking code: RET-YYYYMMDD-XXXX
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
    const returnNumber = `RET-${dateStr}-${randomHex}`;

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [insertResult] = await connection.execute(
      `INSERT INTO return_requests (
        return_number, registration_id, user_id, company_id,
        return_reason, detailed_explanation, item_condition,
        evidence_photo_url, cloudinary_public_id, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested')`,
      [
        returnNumber,
        Number(registration_id),
        userId,
        reg.company_id,
        return_reason,
        detailed_explanation || null,
        item_condition,
        photoUrl,
        photoPublicId,
      ]
    );

    const returnId = insertResult.insertId;

    // Record initial status history
    await connection.execute(
      `INSERT INTO return_status_history (
        return_id, previous_status, new_status, changed_by_user_id, notes
      ) VALUES (?, NULL, 'requested', ?, 'Return request submitted by customer.')`,
      [returnId, userId]
    );

    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Return request submitted successfully.',
      data: {
        return_id: returnId,
        return_number: returnNumber,
        status: 'requested',
        return_window_days: returnWindow,
        days_elapsed: daysElapsed,
      },
    });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Error submitting return request:', error);
    res.status(500).json({ success: false, message: 'Internal error submitting return request.' });
  } finally {
    if (connection) connection.release();
  }
};

// 3. Get customer's return requests
export const getMyReturns = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.execute(
      `SELECT 
        ret.*,
        p.model_name, p.model_number, p.category, p.image_url as product_image,
        c.company_name, c.logo_url as company_logo,
        r.serial_number, r.order_id, r.purchase_date, r.delivery_date
      FROM return_requests ret
      JOIN product_registrations r ON ret.registration_id = r.id
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON ret.company_id = c.id
      WHERE ret.user_id = ?
      ORDER BY ret.created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      message: 'Customer returns retrieved successfully',
      data: rows,
    });
  } catch (error) {
    console.error('Error fetching customer returns:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve returns' });
  }
};

// 4. Get specific return request details with history and messages
export const getReturnDetails = async (req, res) => {
  try {
    const returnId = Number(req.params.id);
    const userId = req.user.id;
    const userRole = req.user.role;

    const [rows] = await pool.execute(
      `SELECT 
        ret.*,
        p.model_name, p.model_number, p.category, p.image_url as product_image, p.return_window_days,
        c.company_name, c.logo_url as company_logo,
        r.serial_number, r.order_id, r.purchase_date, r.delivery_date, r.invoice_url,
        u.full_name as customer_name, u.email as customer_email, u.phone_number as customer_phone
      FROM return_requests ret
      JOIN product_registrations r ON ret.registration_id = r.id
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON ret.company_id = c.id
      JOIN users u ON ret.user_id = u.id
      WHERE ret.id = ?`,
      [returnId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Return request not found' });
    }

    const returnData = rows[0];

    // Authorization check
    if (userRole === 'customer' && returnData.user_id !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied: not your return request' });
    }

    if (userRole === 'company_staff') {
      const [staff] = await pool.execute('SELECT company_id FROM company_staff WHERE user_id = ?', [userId]);
      if (staff.length === 0 || staff[0].company_id !== returnData.company_id) {
        return res.status(403).json({ success: false, message: 'Access denied: return does not belong to your company' });
      }
    }

    // Fetch history
    const [history] = await pool.execute(
      `SELECT h.*, u.full_name as changed_by_name, u.role as changed_by_role
       FROM return_status_history h
       JOIN users u ON h.changed_by_user_id = u.id
       WHERE h.return_id = ?
       ORDER BY h.created_at ASC`,
      [returnId]
    );

    // Fetch messages
    const [messages] = await pool.execute(
      `SELECT m.*, u.full_name as sender_name, u.role as sender_role
       FROM return_messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.return_id = ?
       ORDER BY m.created_at ASC`,
      [returnId]
    );

    res.json({
      success: true,
      data: {
        ...returnData,
        history,
        messages,
      },
    });
  } catch (error) {
    console.error('Error fetching return details:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve return details' });
  }
};

// 5. Get all return requests (Staff scoped to company, Admin global)
export const getAllReturns = async (req, res) => {
  try {
    const userRole = req.user.role;
    const userId = req.user.id;
    const { status, search } = req.query;

    let companyId = null;
    if (userRole === 'company_staff') {
      const [staff] = await pool.execute('SELECT company_id FROM company_staff WHERE user_id = ?', [userId]);
      if (staff.length === 0) {
        return res.status(403).json({ success: false, message: 'Staff member is not assigned to a company.' });
      }
      companyId = staff[0].company_id;
    }

    let query = `
      SELECT 
        ret.*,
        p.model_name, p.model_number,
        c.company_name,
        r.serial_number, r.order_id,
        u.full_name as customer_name, u.email as customer_email
      FROM return_requests ret
      JOIN product_registrations r ON ret.registration_id = r.id
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON ret.company_id = c.id
      JOIN users u ON ret.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (companyId) {
      query += ` AND ret.company_id = ?`;
      params.push(companyId);
    }

    if (status && status !== 'all') {
      query += ` AND ret.status = ?`;
      params.push(status);
    }

    if (search) {
      query += ` AND (ret.return_number LIKE ? OR r.serial_number LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)`;
      const searchWild = `%${search}%`;
      params.push(searchWild, searchWild, searchWild, searchWild);
    }

    query += ` ORDER BY ret.created_at DESC`;

    const [rows] = await pool.execute(query, params);

    res.json({
      success: true,
      message: 'Returns queue retrieved successfully',
      data: rows,
    });
  } catch (error) {
    console.error('Error fetching returns queue:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve returns queue' });
  }
};

// 6. Update return status (Staff / Admin / Customer for shipment)
export const updateReturnStatus = async (req, res) => {
  let connection;
  try {
    const returnId = Number(req.params.id);
    const userId = req.user.id;
    const userRole = req.user.role;
    const { status, notes, refund_amount, refund_reference } = req.body;

    const validStatuses = [
      'requested',
      'approved',
      'rejected',
      'item_shipped',
      'item_received',
      'inspected',
      'refund_processed',
      'cancelled',
    ];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${validStatuses.join(', ')}`,
      });
    }

    // Retrieve return record
    const [rows] = await pool.execute('SELECT * FROM return_requests WHERE id = ?', [returnId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Return request not found' });
    }

    const currentReturn = rows[0];

    // Authorization checks
    if (userRole === 'customer') {
      if (currentReturn.user_id !== userId) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }
      // Customer can only mark as 'item_shipped' or 'cancelled'
      if (!['item_shipped', 'cancelled'].includes(status)) {
        return res.status(403).json({
          success: false,
          message: 'Customers can only update status to "item_shipped" or "cancelled".',
        });
      }
      if (status === 'item_shipped' && currentReturn.status !== 'approved') {
        return res.status(400).json({
          success: false,
          message: 'Cannot ship item before the return request has been approved by the company.',
        });
      }
    } else if (userRole === 'company_staff') {
      const [staff] = await pool.execute('SELECT company_id FROM company_staff WHERE user_id = ?', [userId]);
      if (staff.length === 0 || staff[0].company_id !== currentReturn.company_id) {
        return res.status(403).json({ success: false, message: 'Forbidden: return is outside your company jurisdiction' });
      }
    }

    // If status is rejected or approved, require notes
    if (['rejected', 'approved'].includes(status) && (!notes || notes.trim().length === 0)) {
      return res.status(400).json({
        success: false,
        message: `A mandatory explanation/note is required when setting status to "${status}".`,
      });
    }

    // If status is refund_processed, validate refund fields
    if (status === 'refund_processed') {
      if (!refund_amount || isNaN(Number(refund_amount)) || Number(refund_amount) <= 0) {
        return res.status(400).json({
          success: false,
          message: 'A valid numeric refund amount is required when processing a refund.',
        });
      }
      if (!refund_reference || refund_reference.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'An external payment/refund transaction reference is required.',
        });
      }
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    let updateQuery = `UPDATE return_requests SET status = ?, decision_notes = COALESCE(?, decision_notes)`;
    const updateParams = [status, notes || null];

    if (status === 'refund_processed') {
      updateQuery += `, refund_amount = ?, refund_reference = ?, processed_at = CURRENT_TIMESTAMP`;
      updateParams.push(Number(refund_amount), refund_reference);
    } else if (['approved', 'rejected'].includes(status)) {
      updateQuery += `, processed_at = CURRENT_TIMESTAMP`;
    }

    updateQuery += ` WHERE id = ?`;
    updateParams.push(returnId);

    await connection.execute(updateQuery, updateParams);

    // Audit trail
    await connection.execute(
      `INSERT INTO return_status_history (
        return_id, previous_status, new_status, changed_by_user_id, notes
      ) VALUES (?, ?, ?, ?, ?)`,
      [
        returnId,
        currentReturn.status,
        status,
        userId,
        notes || (status === 'refund_processed' ? `Refund of $${refund_amount} recorded (Ref: ${refund_reference}). External disbursement.` : `Status updated to ${status}`),
      ]
    );

    await connection.commit();

    res.json({
      success: true,
      message: `Return request status updated to "${status}".`,
      data: {
        return_id: returnId,
        previous_status: currentReturn.status,
        new_status: status,
        refund_amount: status === 'refund_processed' ? Number(refund_amount) : currentReturn.refund_amount,
        refund_reference: status === 'refund_processed' ? refund_reference : currentReturn.refund_reference,
      },
    });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Error updating return status:', error);
    res.status(500).json({ success: false, message: 'Failed to update return status' });
  } finally {
    if (connection) connection.release();
  }
};

// 7. Add message to return thread
export const addReturnMessage = async (req, res) => {
  try {
    const returnId = Number(req.params.id);
    const userId = req.user.id;
    const userRole = req.user.role;
    const { message_body } = req.body;

    if (!message_body || message_body.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Message content cannot be empty.' });
    }

    const [rows] = await pool.execute('SELECT user_id, company_id FROM return_requests WHERE id = ?', [returnId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Return request not found.' });
    }

    const returnReq = rows[0];

    // Authorization
    if (userRole === 'customer' && returnReq.user_id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    if (userRole === 'company_staff') {
      const [staff] = await pool.execute('SELECT company_id FROM company_staff WHERE user_id = ?', [userId]);
      if (staff.length === 0 || staff[0].company_id !== returnReq.company_id) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }
    }

    const [result] = await pool.execute(
      `INSERT INTO return_messages (return_id, sender_id, message_body) VALUES (?, ?, ?)`,
      [returnId, userId, message_body.trim()]
    );

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: {
        message_id: result.insertId,
        return_id: returnId,
        sender_id: userId,
        message_body: message_body.trim(),
        created_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error adding return message:', error);
    res.status(500).json({ success: false, message: 'Failed to post message' });
  }
};
