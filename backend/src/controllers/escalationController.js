import pool from '../config/db.js';

// 1. Create a dispute escalation (Customer)
export const createEscalation = async (req, res) => {
  try {
    const userId = req.user.id;
    const { dispute_type, claim_id, return_id, escalation_reason } = req.body;

    if (!dispute_type || !['warranty_claim', 'return_request'].includes(dispute_type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid dispute type. Must be either "warranty_claim" or "return_request".',
      });
    }

    if (!escalation_reason || escalation_reason.trim().length < 15) {
      return res.status(400).json({
        success: false,
        message: 'A clear explanation for escalating the dispute is required (minimum 15 characters).',
      });
    }

    let targetClaimId = null;
    let targetReturnId = null;

    if (dispute_type === 'warranty_claim') {
      if (!claim_id) {
        return res.status(400).json({ success: false, message: 'claim_id is required for warranty claim disputes.' });
      }
      targetClaimId = Number(claim_id);

      // Verify claim ownership
      const [claims] = await pool.execute('SELECT * FROM warranty_claims WHERE id = ?', [targetClaimId]);
      if (claims.length === 0) {
        return res.status(404).json({ success: false, message: 'Warranty claim record not found.' });
      }
      if (req.user.role === 'customer' && claims[0].user_id !== userId) {
        return res.status(403).json({ success: false, message: 'Forbidden: You cannot escalate claims belonging to other users.' });
      }

      // Check for existing active escalation
      const [existing] = await pool.execute(
        `SELECT id, escalation_number, status FROM dispute_escalations 
         WHERE claim_id = ? AND status IN ('pending_arbitration', 'under_investigation')`,
        [targetClaimId]
      );
      if (existing.length > 0) {
        return res.status(400).json({
          success: false,
          message: `An active dispute escalation (${existing[0].escalation_number}) is already being processed with status "${existing[0].status}".`,
        });
      }
    } else if (dispute_type === 'return_request') {
      if (!return_id) {
        return res.status(400).json({ success: false, message: 'return_id is required for return request disputes.' });
      }
      targetReturnId = Number(return_id);

      // Verify return ownership
      const [returns] = await pool.execute('SELECT * FROM return_requests WHERE id = ?', [targetReturnId]);
      if (returns.length === 0) {
        return res.status(404).json({ success: false, message: 'Return request record not found.' });
      }
      if (req.user.role === 'customer' && returns[0].user_id !== userId) {
        return res.status(403).json({ success: false, message: 'Forbidden: You cannot escalate return requests belonging to other users.' });
      }

      // Check for existing active escalation
      const [existing] = await pool.execute(
        `SELECT id, escalation_number, status FROM dispute_escalations 
         WHERE return_id = ? AND status IN ('pending_arbitration', 'under_investigation')`,
        [targetReturnId]
      );
      if (existing.length > 0) {
        return res.status(400).json({
          success: false,
          message: `An active dispute escalation (${existing[0].escalation_number}) is already being processed with status "${existing[0].status}".`,
        });
      }
    }

    // Generate unique tracking code: ESC-YYYYMMDD-XXXX
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
    const escalationNumber = `ESC-${dateStr}-${randomHex}`;

    const [result] = await pool.execute(
      `INSERT INTO dispute_escalations (
        escalation_number, dispute_type, claim_id, return_id,
        escalated_by, escalation_reason, status
      ) VALUES (?, ?, ?, ?, ?, ?, 'pending_arbitration')`,
      [escalationNumber, dispute_type, targetClaimId, targetReturnId, userId, escalation_reason.trim()]
    );

    res.status(201).json({
      success: true,
      message: 'Dispute successfully escalated to ReturnIQ Platform Administrators.',
      data: {
        escalation_id: result.insertId,
        escalation_number: escalationNumber,
        dispute_type,
        status: 'pending_arbitration',
      },
    });
  } catch (error) {
    console.error('Error escalating dispute:', error);
    res.status(500).json({ success: false, message: 'Internal error escalating dispute.' });
  }
};

// 2. Get customer's escalations
export const getMyEscalations = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.execute(
      `SELECT 
        e.*,
        c.claim_number, c.status as claim_status, c.defect_title,
        r.return_number, r.status as return_status, r.return_reason,
        admin.full_name as assigned_admin_name
      FROM dispute_escalations e
      LEFT JOIN warranty_claims c ON e.claim_id = c.id
      LEFT JOIN return_requests r ON e.return_id = r.id
      LEFT JOIN users admin ON e.assigned_admin_id = admin.id
      WHERE e.escalated_by = ?
      ORDER BY e.escalated_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      message: 'Customer escalations retrieved successfully',
      data: rows,
    });
  } catch (error) {
    console.error('Error fetching customer escalations:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve escalations' });
  }
};

// 3. Get all escalations (Admin only)
export const getEscalations = async (req, res) => {
  try {
    const { status, dispute_type } = req.query;

    let query = `
      SELECT 
        e.*,
        u.full_name as customer_name, u.email as customer_email,
        admin.full_name as assigned_admin_name,
        c.claim_number, c.status as claim_status, c.defect_title,
        ret.return_number, ret.status as return_status, ret.return_reason,
        comp.company_name, comp.logo_url as company_logo,
        prod.model_name
      FROM dispute_escalations e
      JOIN users u ON e.escalated_by = u.id
      LEFT JOIN users admin ON e.assigned_admin_id = admin.id
      LEFT JOIN warranty_claims c ON e.claim_id = c.id
      LEFT JOIN return_requests ret ON e.return_id = ret.id
      LEFT JOIN product_registrations reg ON (c.registration_id = reg.id OR ret.registration_id = reg.id)
      LEFT JOIN products prod ON reg.product_id = prod.id
      LEFT JOIN companies comp ON (c.company_id = comp.id OR ret.company_id = comp.id)
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'all') {
      query += ` AND e.status = ?`;
      params.push(status);
    }

    if (dispute_type && dispute_type !== 'all') {
      query += ` AND e.dispute_type = ?`;
      params.push(dispute_type);
    }

    query += ` ORDER BY e.escalated_at DESC`;

    const [rows] = await pool.execute(query, params);

    res.json({
      success: true,
      message: 'Escalations retrieved successfully',
      data: rows,
    });
  } catch (error) {
    console.error('Error fetching all escalations:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve escalations' });
  }
};

// 4. Get escalation details with complete underlying case dossier
export const getEscalationDetails = async (req, res) => {
  try {
    const escalationId = Number(req.params.id);
    const userId = req.user.id;
    const userRole = req.user.role;

    const [rows] = await pool.execute(
      `SELECT 
        e.*,
        u.full_name as customer_name, u.email as customer_email, u.phone_number as customer_phone,
        admin.full_name as assigned_admin_name
      FROM dispute_escalations e
      JOIN users u ON e.escalated_by = u.id
      LEFT JOIN users admin ON e.assigned_admin_id = admin.id
      WHERE e.id = ?`,
      [escalationId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Dispute escalation not found' });
    }

    const escalation = rows[0];

    // Customer can only view own escalation
    if (userRole === 'customer' && escalation.escalated_by !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    let claimDetails = null;
    let returnDetails = null;

    if (escalation.dispute_type === 'warranty_claim' && escalation.claim_id) {
      const [claimRows] = await pool.execute(
        `SELECT 
          c.*, p.model_name, p.model_number, p.category, comp.company_name, comp.logo_url as company_logo,
          reg.serial_number, reg.order_id, reg.purchase_date, reg.warranty_start_date, reg.warranty_end_date, reg.invoice_url
        FROM warranty_claims c
        JOIN product_registrations reg ON c.registration_id = reg.id
        JOIN products p ON reg.product_id = p.id
        JOIN companies comp ON c.company_id = comp.id
        WHERE c.id = ?`,
        [escalation.claim_id]
      );

      if (claimRows.length > 0) {
        const [evidences] = await pool.execute('SELECT * FROM claim_evidences WHERE claim_id = ?', [escalation.claim_id]);
        const [history] = await pool.execute(
          `SELECT h.*, u.full_name as changed_by_name, u.role as changed_by_role
           FROM claim_status_history h
           JOIN users u ON h.changed_by_user_id = u.id
           WHERE h.claim_id = ? ORDER BY h.created_at ASC`,
          [escalation.claim_id]
        );
        const [messages] = await pool.execute(
          `SELECT m.*, u.full_name as sender_name, u.role as sender_role
           FROM claim_messages m
           JOIN users u ON m.sender_id = u.id
           WHERE m.claim_id = ? ORDER BY m.created_at ASC`,
          [escalation.claim_id]
        );

        claimDetails = {
          ...claimRows[0],
          evidences,
          history,
          messages,
        };
      }
    } else if (escalation.dispute_type === 'return_request' && escalation.return_id) {
      const [returnRows] = await pool.execute(
        `SELECT 
          ret.*, p.model_name, p.model_number, p.category, p.return_window_days,
          comp.company_name, comp.logo_url as company_logo,
          reg.serial_number, reg.order_id, reg.purchase_date, reg.delivery_date, reg.invoice_url
        FROM return_requests ret
        JOIN product_registrations reg ON ret.registration_id = reg.id
        JOIN products p ON reg.product_id = p.id
        JOIN companies comp ON ret.company_id = comp.id
        WHERE ret.id = ?`,
        [escalation.return_id]
      );

      if (returnRows.length > 0) {
        const [history] = await pool.execute(
          `SELECT h.*, u.full_name as changed_by_name, u.role as changed_by_role
           FROM return_status_history h
           JOIN users u ON h.changed_by_user_id = u.id
           WHERE h.return_id = ? ORDER BY h.created_at ASC`,
          [escalation.return_id]
        );
        const [messages] = await pool.execute(
          `SELECT m.*, u.full_name as sender_name, u.role as sender_role
           FROM return_messages m
           JOIN users u ON m.sender_id = u.id
           WHERE m.return_id = ? ORDER BY m.created_at ASC`,
          [escalation.return_id]
        );

        returnDetails = {
          ...returnRows[0],
          history,
          messages,
        };
      }
    }

    res.json({
      success: true,
      data: {
        ...escalation,
        claim_details: claimDetails,
        return_details: returnDetails,
      },
    });
  } catch (error) {
    console.error('Error fetching escalation details:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve escalation details' });
  }
};

// 5. Arbitrate dispute escalation (Admin only)
export const arbitrateEscalation = async (req, res) => {
  let connection;
  try {
    const escalationId = Number(req.params.id);
    const adminId = req.user.id;
    const { status, ruling_decision, admin_notes } = req.body;

    const validStatuses = ['pending_arbitration', 'under_investigation', 'ruling_issued', 'dismissed'];
    const validRulings = ['favor_customer', 'favor_company', 'compromise', 'none'];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${validStatuses.join(', ')}`,
      });
    }

    if (ruling_decision && !validRulings.includes(ruling_decision)) {
      return res.status(400).json({
        success: false,
        message: `Invalid ruling decision. Allowed values: ${validRulings.join(', ')}`,
      });
    }

    if ((status === 'ruling_issued' || (ruling_decision && ruling_decision !== 'none')) && (!admin_notes || admin_notes.trim().length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'Comprehensive administrative arbitration notes are required when rendering a ruling.',
      });
    }

    const [rows] = await pool.execute('SELECT * FROM dispute_escalations WHERE id = ?', [escalationId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Escalation record not found' });
    }

    const escalation = rows[0];
    const newStatus = status || escalation.status;
    const newRuling = ruling_decision || escalation.ruling_decision;
    const isResolved = ['ruling_issued', 'dismissed'].includes(newStatus);

    connection = await pool.getConnection();
    await connection.beginTransaction();

    await connection.execute(
      `UPDATE dispute_escalations SET
        status = ?,
        ruling_decision = ?,
        admin_notes = COALESCE(?, admin_notes),
        assigned_admin_id = ?,
        resolved_at = ${isResolved ? 'CURRENT_TIMESTAMP' : 'resolved_at'}
      WHERE id = ?`,
      [newStatus, newRuling, admin_notes ? admin_notes.trim() : null, adminId, escalationId]
    );

    // If arbitration ruled in favor of customer, optionally overturn the underlying claim or return
    if (newRuling === 'favor_customer') {
      if (escalation.dispute_type === 'warranty_claim' && escalation.claim_id) {
        await connection.execute(
          `UPDATE warranty_claims SET status = 'approved' WHERE id = ?`,
          [escalation.claim_id]
        );
        await connection.execute(
          `INSERT INTO claim_status_history (claim_id, previous_status, new_status, changed_by_user_id, notes)
           VALUES (?, 'rejected', 'approved', ?, ?)`,
          [
            escalation.claim_id,
            adminId,
            `Overturned by ReturnIQ Platform Arbitration (${escalation.escalation_number}): Ruling in favor of customer. ${admin_notes ? admin_notes.trim() : ''}`,
          ]
        );
      } else if (escalation.dispute_type === 'return_request' && escalation.return_id) {
        await connection.execute(
          `UPDATE return_requests SET status = 'approved' WHERE id = ?`,
          [escalation.return_id]
        );
        await connection.execute(
          `INSERT INTO return_status_history (return_id, previous_status, new_status, changed_by_user_id, notes)
           VALUES (?, 'rejected', 'approved', ?, ?)`,
          [
            escalation.return_id,
            adminId,
            `Overturned by ReturnIQ Platform Arbitration (${escalation.escalation_number}): Ruling in favor of customer. ${admin_notes ? admin_notes.trim() : ''}`,
          ]
        );
      }
    }

    await connection.commit();

    res.json({
      success: true,
      message: `Dispute escalation successfully updated to "${newStatus}" with ruling "${newRuling}".`,
      data: {
        escalation_id: escalationId,
        status: newStatus,
        ruling_decision: newRuling,
        admin_notes: admin_notes ? admin_notes.trim() : escalation.admin_notes,
      },
    });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Error arbitrating dispute escalation:', error);
    res.status(500).json({ success: false, message: 'Failed to arbitrate escalation' });
  } finally {
    if (connection) connection.release();
  }
};
