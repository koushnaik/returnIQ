import pool from '../config/db.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';

// 1. Get eligible product registrations for submitting a warranty claim
export const getEligibleRegistrations = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.execute(
      `SELECT 
        r.id, r.product_id, r.serial_number, r.order_id, r.purchase_date,
        r.warranty_start_date, r.warranty_end_date, r.verification_status,
        p.model_name, p.model_number, p.category, p.image_url as product_image,
        c.id as company_id, c.company_name, c.logo_url as company_logo,
        DATEDIFF(r.warranty_end_date, CURRENT_DATE) as days_remaining
      FROM product_registrations r
      JOIN products p ON r.product_id = p.id
      JOIN companies c ON p.company_id = c.id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC`,
      [userId]
    );

    const enriched = rows.map((r) => {
      const daysRemaining = Number(r.days_remaining);
      const isExpired = daysRemaining < 0;
      const isFlagged = r.verification_status === 'flagged';
      const isEligible = !isExpired && !isFlagged;

      let ineligibilityReason = null;
      if (isFlagged) {
        ineligibilityReason = 'This registration has been flagged by company audit and cannot file standard claims.';
      } else if (isExpired) {
        ineligibilityReason = `Factory warranty expired on ${new Date(r.warranty_end_date).toLocaleDateString()}.`;
      }

      return {
        ...r,
        days_remaining: daysRemaining,
        is_eligible_for_claim: isEligible,
        ineligibility_reason: ineligibilityReason,
      };
    });

    res.json({
      success: true,
      message: 'Eligible registrations retrieved',
      data: enriched,
    });
  } catch (error) {
    console.error('Error fetching eligible registrations:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve eligible registrations' });
  }
};

// 2. Submit a new warranty claim (Customer)
export const submitClaim = async (req, res) => {
  let connection;
  try {
    const userId = req.user.id;
    const {
      registration_id,
      defect_title,
      defect_category,
      defect_description,
      issue_started_date,
      troubleshooting_attempted,
    } = req.body;

    // Validate inputs
    if (!registration_id || !defect_title || !defect_category || !defect_description || !issue_started_date) {
      return res.status(400).json({
        success: false,
        message: 'Registration ID, defect title, defect category, description, and issue started date are required.',
      });
    }

    // Retrieve and validate registration
    const [regs] = await pool.execute(
      `SELECT 
        r.*,
        p.company_id, p.model_name,
        DATEDIFF(r.warranty_end_date, CURRENT_DATE) as days_remaining
      FROM product_registrations r
      JOIN products p ON r.product_id = p.id
      WHERE r.id = ?`,
      [Number(registration_id)]
    );

    if (regs.length === 0) {
      return res.status(404).json({ success: false, message: 'Registration record not found' });
    }

    const reg = regs[0];

    // Ownership check (Customer can only file for own product; Admin can bypass)
    if (req.user.role === 'customer' && reg.user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only file warranty claims for your own registered products.',
      });
    }

    // Flagged registration check
    if (reg.verification_status === 'flagged') {
      return res.status(400).json({
        success: false,
        message: 'This registration has been flagged by company audit. Standard warranty claims cannot be submitted.',
      });
    }

    // Expiration check
    if (Number(reg.days_remaining) < 0) {
      return res.status(400).json({
        success: false,
        message: `The manufacturer warranty for this item expired on ${new Date(reg.warranty_end_date).toLocaleDateString()}. Standard warranty claims cannot be filed for out-of-warranty products.`,
      });
    }

    // Evidence validation: Require either uploaded files or provided evidence URLs
    const uploadedFiles = req.files || [];
    let evidencePayload = [];

    if (req.body.evidence_items) {
      try {
        evidencePayload = typeof req.body.evidence_items === 'string'
          ? JSON.parse(req.body.evidence_items)
          : req.body.evidence_items;
      } catch (e) {
        // Ignore json parse error
      }
    }

    if (uploadedFiles.length === 0 && evidencePayload.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one photo, video, or diagnostic evidence proof of the defect is required to submit a claim.',
      });
    }

    // Upload files to Cloudinary
    for (const file of uploadedFiles) {
      let fileType = 'image';
      if (file.mimetype.startsWith('video/')) fileType = 'video';
      else if (file.mimetype === 'application/pdf') fileType = 'document';

      const uploadRes = await uploadBufferToCloudinary(file.buffer, {
        folder: 'returniq/claims',
        resource_type: 'auto',
      });

      evidencePayload.push({
        file_url: uploadRes.secure_url,
        cloudinary_public_id: uploadRes.public_id,
        file_type: fileType,
        file_name: file.originalname || 'evidence_proof',
        caption: req.body.caption || 'Defect Evidence',
      });
    }

    // Generate Unique Claim Number (CLM-YYYYMMDD-XXXX)
    const dateSegment = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomSegment = Math.floor(1000 + Math.random() * 9000);
    const claimNumber = `CLM-${dateSegment}-${randomSegment}`;

    // Execute Multi-table MySQL Transaction
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [claimResult] = await connection.execute(
      `INSERT INTO warranty_claims (
        claim_number, registration_id, user_id, company_id,
        defect_title, defect_category, defect_description,
        issue_started_date, troubleshooting_attempted, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted')`,
      [
        claimNumber,
        reg.id,
        userId,
        reg.company_id,
        defect_title.trim(),
        defect_category.trim(),
        defect_description.trim(),
        issue_started_date,
        troubleshooting_attempted ? troubleshooting_attempted.trim() : null,
      ]
    );

    const claimId = claimResult.insertId;

    // Insert evidences
    for (const item of evidencePayload) {
      await connection.execute(
        `INSERT INTO claim_evidences (
          claim_id, file_url, cloudinary_public_id, file_type, file_name, caption
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          claimId,
          item.file_url,
          item.cloudinary_public_id || 'manual_evidence',
          item.file_type || 'image',
          item.file_name || 'proof_evidence',
          item.caption || null,
        ]
      );
    }

    // Insert initial status history
    await connection.execute(
      `INSERT INTO claim_status_history (
        claim_id, previous_status, new_status, changed_by_user_id, notes
      ) VALUES (?, NULL, 'submitted', ?, 'Initial claim submitted by customer')`,
      [claimId, userId]
    );

    await connection.commit();
    connection.release();
    connection = null;

    res.status(201).json({
      success: true,
      message: 'Warranty claim successfully submitted and routed to manufacturer department.',
      data: {
        claim_id: claimId,
        claim_number: claimNumber,
        status: 'submitted',
        defect_title,
        evidence_count: evidencePayload.length,
        submitted_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
      connection.release();
    }
    console.error('Error submitting warranty claim:', error);
    res.status(500).json({ success: false, message: 'Failed to submit warranty claim' });
  }
};

// 3. Get customer's own claims
export const getMyClaims = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status, search } = req.query;

    let query = `
      SELECT 
        c.*,
        p.model_name, p.model_number, p.category as product_category, p.image_url as product_image,
        comp.company_name, comp.logo_url as company_logo, comp.support_email,
        r.serial_number, r.order_id, r.warranty_end_date,
        (SELECT COUNT(*) FROM claim_evidences WHERE claim_id = c.id) as evidence_count,
        (SELECT COUNT(*) FROM claim_messages WHERE claim_id = c.id) as message_count
      FROM warranty_claims c
      JOIN product_registrations r ON c.registration_id = r.id
      JOIN products p ON r.product_id = p.id
      JOIN companies comp ON c.company_id = comp.id
      WHERE c.user_id = ?
    `;
    const params = [userId];

    if (status && status !== 'ALL') {
      query += ` AND c.status = ?`;
      params.push(status);
    }

    if (search) {
      query += ` AND (c.claim_number LIKE ? OR c.defect_title LIKE ? OR p.model_name LIKE ? OR r.serial_number LIKE ?)`;
      const searchPattern = `%${search.trim()}%`;
      params.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }

    query += ` ORDER BY c.submitted_at DESC`;

    const [claims] = await pool.execute(query, params);

    res.json({
      success: true,
      message: 'Claims retrieved successfully',
      data: claims,
    });
  } catch (error) {
    console.error('Error fetching customer claims:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve your warranty claims' });
  }
};

// 4. Get single claim details (Customer, Staff, Admin)
export const getClaimById = async (req, res) => {
  try {
    const claimId = Number(req.params.id);

    const [claims] = await pool.execute(
      `SELECT 
        c.*,
        p.model_name, p.model_number, p.category as product_category, p.image_url as product_image,
        comp.id as company_id, comp.company_name, comp.logo_url as company_logo, comp.support_email, comp.support_phone,
        r.serial_number, r.order_id, r.purchase_date, r.warranty_start_date, r.warranty_end_date, r.invoice_url,
        u.full_name as customer_name, u.email as customer_email, u.phone_number as customer_phone
      FROM warranty_claims c
      JOIN product_registrations r ON c.registration_id = r.id
      JOIN products p ON r.product_id = p.id
      JOIN companies comp ON c.company_id = comp.id
      JOIN users u ON c.user_id = u.id
      WHERE c.id = ?`,
      [claimId]
    );

    if (claims.length === 0) {
      return res.status(404).json({ success: false, message: 'Warranty claim record not found' });
    }

    const claim = claims[0];

    // Customer Data Isolation
    if (req.user.role === 'customer' && claim.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to view this warranty claim.',
      });
    }

    // Company Staff Isolation
    if (req.user.role === 'company_staff') {
      const [staffCheck] = await pool.execute(
        'SELECT company_id FROM company_staff WHERE user_id = ?',
        [req.user.id]
      );
      if (staffCheck.length === 0 || staffCheck[0].company_id !== claim.company_id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot access claims belonging to another company.',
        });
      }
    }

    // Fetch evidences
    const [evidences] = await pool.execute(
      'SELECT id, file_url, cloudinary_public_id, file_type, file_name, caption, uploaded_at FROM claim_evidences WHERE claim_id = ? ORDER BY uploaded_at ASC',
      [claimId]
    );

    // Fetch status history
    const [history] = await pool.execute(
      `SELECT 
        h.id, h.previous_status, h.new_status, h.notes, h.created_at,
        u.full_name as changed_by_name, u.role as changed_by_role
      FROM claim_status_history h
      JOIN users u ON h.changed_by_user_id = u.id
      WHERE h.claim_id = ?
      ORDER BY h.created_at ASC`,
      [claimId]
    );

    // Fetch threaded messages
    const [messages] = await pool.execute(
      `SELECT 
        m.id, m.message_body, m.attachment_url, m.created_at,
        u.id as sender_id, u.full_name as sender_name, u.role as sender_role
      FROM claim_messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.claim_id = ?
      ORDER BY m.created_at ASC`,
      [claimId]
    );

    res.json({
      success: true,
      data: {
        ...claim,
        evidences,
        history,
        messages,
      },
    });
  } catch (error) {
    console.error('Error fetching claim details:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve warranty claim details' });
  }
};

// 5. Get company claims queue (Company Staff & Admin)
export const getCompanyClaims = async (req, res) => {
  try {
    const { status, product_id, search, company_id } = req.query;

    let query = `
      SELECT 
        c.*,
        p.model_name, p.model_number, p.category as product_category,
        comp.company_name, comp.logo_url as company_logo,
        r.serial_number, r.order_id,
        u.full_name as customer_name, u.email as customer_email,
        (SELECT COUNT(*) FROM claim_evidences WHERE claim_id = c.id) as evidence_count
      FROM warranty_claims c
      JOIN product_registrations r ON c.registration_id = r.id
      JOIN products p ON r.product_id = p.id
      JOIN companies comp ON c.company_id = comp.id
      JOIN users u ON c.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    // Company isolation for staff
    if (req.user.role === 'company_staff') {
      const [staffCheck] = await pool.execute(
        'SELECT company_id FROM company_staff WHERE user_id = ?',
        [req.user.id]
      );
      if (staffCheck.length === 0) {
        return res.json({ success: true, data: [] });
      }
      query += ` AND c.company_id = ?`;
      params.push(staffCheck[0].company_id);
    } else if (company_id) {
      query += ` AND c.company_id = ?`;
      params.push(Number(company_id));
    }

    if (status && status !== 'ALL') {
      query += ` AND c.status = ?`;
      params.push(status);
    }

    if (product_id) {
      query += ` AND r.product_id = ?`;
      params.push(Number(product_id));
    }

    if (search) {
      query += ` AND (c.claim_number LIKE ? OR c.defect_title LIKE ? OR r.serial_number LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)`;
      const searchPattern = `%${search.trim()}%`;
      params.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
    }

    query += ` ORDER BY c.submitted_at DESC`;

    const [claims] = await pool.execute(query, params);

    res.json({
      success: true,
      message: 'Claims queue retrieved',
      data: claims,
    });
  } catch (error) {
    console.error('Error fetching company claims queue:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve claims queue' });
  }
};

// 6. Update claim status (Under Review, Approve, Reject, More Info Required)
export const updateClaimStatus = async (req, res) => {
  let connection;
  try {
    const claimId = Number(req.params.id);
    const { status, notes, resolution_type } = req.body;

    const allowedStatuses = [
      'under_review',
      'more_info_required',
      'approved',
      'rejected',
      'in_repair',
      'replacement_dispatched',
      'resolved',
      'closed',
    ];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid claim status. Must be one of: ${allowedStatuses.join(', ')}`,
      });
    }

    // Notes mandatory for decisions
    if (['approved', 'rejected', 'more_info_required'].includes(status) && (!notes || !notes.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Decision notes are required when approving, rejecting, or requesting additional information.',
      });
    }

    // Resolution type mandatory for approval
    if (status === 'approved' && (!resolution_type || !['repair', 'replacement', 'refund_store_credit'].includes(resolution_type))) {
      return res.status(400).json({
        success: false,
        message: "Resolution type ('repair', 'replacement', or 'refund_store_credit') is required for claim approval.",
      });
    }

    // Verify claim and company ownership
    const [claims] = await pool.execute('SELECT * FROM warranty_claims WHERE id = ?', [claimId]);
    if (claims.length === 0) {
      return res.status(404).json({ success: false, message: 'Warranty claim record not found' });
    }

    const claim = claims[0];

    if (req.user.role === 'company_staff') {
      const [staffCheck] = await pool.execute(
        'SELECT company_id FROM company_staff WHERE user_id = ?',
        [req.user.id]
      );
      if (staffCheck.length === 0 || staffCheck[0].company_id !== claim.company_id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot modify claims belonging to another company.',
        });
      }
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    let updateQuery = `UPDATE warranty_claims SET status = ?, decision_notes = ?`;
    const updateParams = [status, notes ? notes.trim() : claim.decision_notes];

    if (status === 'approved') {
      updateQuery += `, resolution_type = ?`;
      updateParams.push(resolution_type);
    }

    if (status === 'more_info_required') {
      updateQuery += `, action_required_notes = ?`;
      updateParams.push(notes ? notes.trim() : null);
    }

    if (status === 'resolved') {
      updateQuery += `, resolved_at = CURRENT_TIMESTAMP`;
    }

    updateQuery += ` WHERE id = ?`;
    updateParams.push(claimId);

    await connection.execute(updateQuery, updateParams);

    // Record audit status transition
    await connection.execute(
      `INSERT INTO claim_status_history (
        claim_id, previous_status, new_status, changed_by_user_id, notes
      ) VALUES (?, ?, ?, ?, ?)`,
      [claimId, claim.status, status, req.user.id, notes ? notes.trim() : `Status changed to ${status}`]
    );

    await connection.commit();
    connection.release();
    connection = null;

    res.json({
      success: true,
      message: `Claim status updated to ${status}`,
      data: {
        claim_id: claimId,
        previous_status: claim.status,
        new_status: status,
        resolution_type: status === 'approved' ? resolution_type : claim.resolution_type,
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
      connection.release();
    }
    console.error('Error updating claim status:', error);
    res.status(500).json({ success: false, message: 'Failed to update claim status' });
  }
};

// 7. Update logistics / repair progress milestones
export const updateLogisticsStatus = async (req, res) => {
  try {
    const claimId = Number(req.params.id);
    const { logistics_status, notes } = req.body;

    if (!logistics_status || !logistics_status.trim()) {
      return res.status(400).json({ success: false, message: 'Logistics status description is required' });
    }

    const [claims] = await pool.execute('SELECT * FROM warranty_claims WHERE id = ?', [claimId]);
    if (claims.length === 0) {
      return res.status(404).json({ success: false, message: 'Claim not found' });
    }

    const claim = claims[0];

    if (req.user.role === 'company_staff') {
      const [staffCheck] = await pool.execute(
        'SELECT company_id FROM company_staff WHERE user_id = ?',
        [req.user.id]
      );
      if (staffCheck.length === 0 || staffCheck[0].company_id !== claim.company_id) {
        return res.status(403).json({ success: false, message: 'Forbidden: Unauthorized company action' });
      }
    }

    await pool.execute(
      'UPDATE warranty_claims SET current_logistics_status = ? WHERE id = ?',
      [logistics_status.trim(), claimId]
    );

    await pool.execute(
      `INSERT INTO claim_status_history (
        claim_id, previous_status, new_status, changed_by_user_id, notes
      ) VALUES (?, ?, ?, ?, ?)`,
      [claimId, claim.status, claim.status, req.user.id, `Logistics Milestone: ${logistics_status.trim()}${notes ? ` - ${notes}` : ''}`]
    );

    res.json({
      success: true,
      message: 'Logistics progress updated',
      data: {
        claim_id: claimId,
        current_logistics_status: logistics_status.trim(),
      },
    });
  } catch (error) {
    console.error('Error updating logistics:', error);
    res.status(500).json({ success: false, message: 'Failed to update logistics milestone' });
  }
};

// 8. Post message / reply on claim thread (Customer, Staff, Admin)
export const postClaimMessage = async (req, res) => {
  let connection;
  try {
    const claimId = Number(req.params.id);
    const { message_body, attachment_url } = req.body;

    if (!message_body || !message_body.trim()) {
      return res.status(400).json({ success: false, message: 'Message body cannot be empty' });
    }

    const [claims] = await pool.execute('SELECT * FROM warranty_claims WHERE id = ?', [claimId]);
    if (claims.length === 0) {
      return res.status(404).json({ success: false, message: 'Claim not found' });
    }

    const claim = claims[0];

    // Access check
    if (req.user.role === 'customer' && claim.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    if (req.user.role === 'company_staff') {
      const [staffCheck] = await pool.execute(
        'SELECT company_id FROM company_staff WHERE user_id = ?',
        [req.user.id]
      );
      if (staffCheck.length === 0 || staffCheck[0].company_id !== claim.company_id) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [msgResult] = await connection.execute(
      'INSERT INTO claim_messages (claim_id, sender_id, message_body, attachment_url) VALUES (?, ?, ?, ?)',
      [claimId, req.user.id, message_body.trim(), attachment_url || null]
    );

    // If customer replied while claim was in 'more_info_required', automatically return it to 'under_review'
    if (req.user.role === 'customer' && claim.status === 'more_info_required') {
      await connection.execute(
        `UPDATE warranty_claims SET status = 'under_review', customer_reply_notes = ? WHERE id = ?`,
        [message_body.trim(), claimId]
      );

      await connection.execute(
        `INSERT INTO claim_status_history (
          claim_id, previous_status, new_status, changed_by_user_id, notes
        ) VALUES (?, 'more_info_required', 'under_review', ?, 'Customer responded with requested clarification')`,
        [claimId, req.user.id]
      );
    }

    await connection.commit();
    connection.release();
    connection = null;

    res.status(201).json({
      success: true,
      message: 'Message posted to claim thread',
      data: {
        id: msgResult.insertId,
        claim_id: claimId,
        sender_id: req.user.id,
        sender_name: req.user.full_name,
        message_body: message_body.trim(),
        created_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
      connection.release();
    }
    console.error('Error posting message:', error);
    res.status(500).json({ success: false, message: 'Failed to post message' });
  }
};
