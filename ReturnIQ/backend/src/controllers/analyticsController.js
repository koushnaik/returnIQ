import pool from '../config/db.js';
import PDFDocument from 'pdfkit';

// 1. Customer Personal Analytics
export const getCustomerAnalytics = async (req, res) => {
  try {
    const userId = req.user.role === 'admin' && req.query.user_id ? Number(req.query.user_id) : req.user.id;

    // Overview KPIs
    const [kpiRows] = await pool.execute(
      `SELECT 
        COUNT(DISTINCT r.id) as total_registrations,
        SUM(CASE WHEN r.warranty_end_date >= CURRENT_DATE AND r.verification_status != 'flagged' THEN 1 ELSE 0 END) as active_warranties,
        SUM(CASE WHEN r.warranty_end_date >= CURRENT_DATE AND DATEDIFF(r.warranty_end_date, CURRENT_DATE) <= 30 AND r.verification_status != 'flagged' THEN 1 ELSE 0 END) as expiring_warranties,
        SUM(CASE WHEN r.warranty_end_date < CURRENT_DATE THEN 1 ELSE 0 END) as expired_warranties,
        (SELECT COUNT(*) FROM warranty_claims c WHERE c.user_id = ?) as total_claims,
        (SELECT COUNT(*) FROM warranty_claims c WHERE c.user_id = ? AND c.status IN ('more_info_required', 'submitted', 'under_review')) as claims_awaiting_action,
        (SELECT COUNT(*) FROM warranty_claims c WHERE c.user_id = ? AND c.status IN ('approved', 'in_repair', 'replacement_dispatched', 'resolved')) as approved_claims,
        (SELECT COUNT(*) FROM warranty_claims c WHERE c.user_id = ? AND c.status = 'rejected') as rejected_claims,
        (SELECT COUNT(*) FROM return_requests ret WHERE ret.user_id = ?) as total_returns,
        (SELECT COUNT(*) FROM return_requests ret WHERE ret.user_id = ? AND ret.status IN ('requested', 'approved', 'item_shipped', 'item_received', 'inspected')) as returns_in_progress,
        (SELECT COUNT(*) FROM return_requests ret WHERE ret.user_id = ? AND ret.status = 'refund_processed') as refunded_returns,
        (SELECT COALESCE(SUM(ret.refund_amount), 0) FROM return_requests ret WHERE ret.user_id = ? AND ret.status = 'refund_processed') as total_refunded_amount
       FROM product_registrations r
       WHERE r.user_id = ?`,
      [userId, userId, userId, userId, userId, userId, userId, userId, userId]
    );

    const kpis = kpiRows[0] || {};

    // Upcoming warranty expiries (within next 30 days)
    const [expiringProducts] = await pool.execute(
      `SELECT 
        r.id, r.serial_number, r.warranty_end_date,
        p.model_name, p.image_url as product_image,
        c.company_name, c.logo_url as company_logo,
        DATEDIFF(r.warranty_end_date, CURRENT_DATE) as days_remaining
       FROM product_registrations r
       JOIN products p ON r.product_id = p.id
       JOIN companies c ON p.company_id = c.id
       WHERE r.user_id = ? 
         AND r.warranty_end_date >= CURRENT_DATE 
         AND DATEDIFF(r.warranty_end_date, CURRENT_DATE) <= 30
         AND r.verification_status != 'flagged'
       ORDER BY r.warranty_end_date ASC
       LIMIT 5`,
      [userId]
    );

    // Recent activity feed across registrations, claims, and returns
    const [recentRegistrations] = await pool.execute(
      `SELECT 'registration' as activity_type, r.id, p.model_name as title, r.verification_status as status, r.created_at
       FROM product_registrations r
       JOIN products p ON r.product_id = p.id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC LIMIT 4`,
      [userId]
    );

    const [recentClaims] = await pool.execute(
      `SELECT 'claim' as activity_type, c.id, c.defect_title as title, c.status, c.submitted_at as created_at
       FROM warranty_claims c
       WHERE c.user_id = ?
       ORDER BY c.submitted_at DESC LIMIT 4`,
      [userId]
    );

    const [recentReturns] = await pool.execute(
      `SELECT 'return' as activity_type, ret.id, ret.return_reason as title, ret.status, ret.created_at
       FROM return_requests ret
       WHERE ret.user_id = ?
       ORDER BY ret.created_at DESC LIMIT 4`,
      [userId]
    );

    // Combine & sort recent activities
    const recentActivity = [...recentRegistrations, ...recentClaims, ...recentReturns]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 6);

    // Claim status distribution for chart
    const [claimStatusDist] = await pool.execute(
      `SELECT status, COUNT(*) as count 
       FROM warranty_claims 
       WHERE user_id = ? 
       GROUP BY status`,
      [userId]
    );

    res.json({
      success: true,
      data: {
        kpis: {
          total_registrations: Number(kpis.total_registrations || 0),
          active_warranties: Number(kpis.active_warranties || 0),
          expiring_warranties: Number(kpis.expiring_warranties || 0),
          expired_warranties: Number(kpis.expired_warranties || 0),
          total_claims: Number(kpis.total_claims || 0),
          claims_awaiting_action: Number(kpis.claims_awaiting_action || 0),
          approved_claims: Number(kpis.approved_claims || 0),
          rejected_claims: Number(kpis.rejected_claims || 0),
          total_returns: Number(kpis.total_returns || 0),
          returns_in_progress: Number(kpis.returns_in_progress || 0),
          refunded_returns: Number(kpis.refunded_returns || 0),
          total_refunded_amount: Number(kpis.total_refunded_amount || 0),
        },
        upcoming_expiries: expiringProducts,
        recent_activity: recentActivity,
        claim_status_distribution: claimStatusDist,
      },
    });
  } catch (error) {
    console.error('Error fetching customer analytics:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve customer analytics.' });
  }
};

// 2. Company Intelligence Analytics
export const getCompanyIntelligence = async (req, res) => {
  try {
    const userRole = req.user.role;
    const userId = req.user.id;
    let targetCompanyId = null;

    if (userRole === 'company_staff') {
      const [staff] = await pool.execute('SELECT company_id FROM company_staff WHERE user_id = ?', [userId]);
      if (staff.length === 0) {
        return res.status(403).json({ success: false, message: 'Forbidden: Staff not linked to any company.' });
      }
      targetCompanyId = staff[0].company_id;
    } else if (userRole === 'admin') {
      targetCompanyId = req.query.company_id ? Number(req.query.company_id) : null;
      if (!targetCompanyId) {
        // Fallback to first company if not specified
        const [firstComp] = await pool.execute('SELECT id FROM companies ORDER BY id ASC LIMIT 1');
        if (firstComp.length > 0) targetCompanyId = firstComp[0].id;
      }
    }

    if (!targetCompanyId) {
      return res.status(400).json({ success: false, message: 'Company ID required.' });
    }

    const { startDate, endDate, category, productId } = req.query;

    // Build date filters
    let dateFilterSql = '';
    const filterParams = [targetCompanyId];

    if (startDate) {
      dateFilterSql += ' AND c.submitted_at >= ?';
      filterParams.push(startDate);
    }
    if (endDate) {
      dateFilterSql += ' AND c.submitted_at <= ?';
      filterParams.push(endDate);
    }
    if (category && category !== 'all') {
      dateFilterSql += ' AND p.category = ?';
      filterParams.push(category);
    }
    if (productId && productId !== 'all') {
      dateFilterSql += ' AND p.id = ?';
      filterParams.push(Number(productId));
    }

    // 1. Fetch Company Info
    const [companies] = await pool.execute('SELECT id, company_name, logo_url FROM companies WHERE id = ?', [targetCompanyId]);
    if (companies.length === 0) {
      return res.status(404).json({ success: false, message: 'Company not found.' });
    }
    const company = companies[0];

    // 2. Overall Registration KPIs
    const [regKpis] = await pool.execute(
      `SELECT 
        COUNT(r.id) as total_registrations,
        SUM(CASE WHEN r.verification_status = 'verified' THEN 1 ELSE 0 END) as verified_registrations,
        SUM(CASE WHEN r.verification_status = 'pending_verification' THEN 1 ELSE 0 END) as pending_audits,
        SUM(CASE WHEN r.verification_status = 'flagged' THEN 1 ELSE 0 END) as flagged_registrations
       FROM product_registrations r
       JOIN products p ON r.product_id = p.id
       WHERE p.company_id = ?`,
      [targetCompanyId]
    );

    // 3. Claims KPIs with filters
    const [claimKpis] = await pool.execute(
      `SELECT 
        COUNT(c.id) as total_claims,
        SUM(CASE WHEN c.status IN ('submitted', 'under_review', 'more_info_required') THEN 1 ELSE 0 END) as pending_claims,
        SUM(CASE WHEN c.status IN ('approved', 'in_repair', 'replacement_dispatched', 'resolved') THEN 1 ELSE 0 END) as approved_claims,
        SUM(CASE WHEN c.status = 'rejected' THEN 1 ELSE 0 END) as rejected_claims,
        SUM(CASE WHEN c.status = 'resolved' THEN 1 ELSE 0 END) as resolved_claims,
        ROUND(AVG(CASE WHEN c.resolved_at IS NOT NULL THEN GREATEST(1, DATEDIFF(c.resolved_at, c.submitted_at)) ELSE NULL END), 1) as avg_resolution_days
       FROM warranty_claims c
       JOIN products p ON c.registration_id = (SELECT r.id FROM product_registrations r WHERE r.id = c.registration_id)
       WHERE c.company_id = ? ${dateFilterSql}`,
      filterParams
    );

    // 4. Returns KPIs with filters
    let returnDateFilterSql = '';
    const returnParams = [targetCompanyId];
    if (startDate) {
      returnDateFilterSql += ' AND ret.created_at >= ?';
      returnParams.push(startDate);
    }
    if (endDate) {
      returnDateFilterSql += ' AND ret.created_at <= ?';
      returnParams.push(endDate);
    }

    const [returnKpis] = await pool.execute(
      `SELECT 
        COUNT(ret.id) as total_returns,
        SUM(CASE WHEN ret.status = 'approved' THEN 1 ELSE 0 END) as approved_returns,
        SUM(CASE WHEN ret.status = 'rejected' THEN 1 ELSE 0 END) as rejected_returns,
        SUM(CASE WHEN ret.status = 'refund_processed' THEN 1 ELSE 0 END) as refund_processed_returns,
        COALESCE(SUM(CASE WHEN ret.status = 'refund_processed' THEN ret.refund_amount ELSE 0 END), 0) as total_refunds_recorded
       FROM return_requests ret
       WHERE ret.company_id = ? ${returnDateFilterSql}`,
      returnParams
    );

    const totalClaimsCount = Number(claimKpis[0]?.total_claims || 0);
    const approvedClaimsCount = Number(claimKpis[0]?.approved_claims || 0);
    const rejectedClaimsCount = Number(claimKpis[0]?.rejected_claims || 0);
    const decidedClaims = approvedClaimsCount + rejectedClaimsCount;
    const approvalRatio = decidedClaims > 0 ? Number(((approvedClaimsCount / decidedClaims) * 100).toFixed(1)) : 0;

    // 5. Defect Categories Breakdown
    const [defectCategories] = await pool.execute(
      `SELECT c.defect_category, COUNT(c.id) as count
       FROM warranty_claims c
       JOIN products p ON c.registration_id = (SELECT r.id FROM product_registrations r WHERE r.id = c.registration_id)
       WHERE c.company_id = ? ${dateFilterSql}
       GROUP BY c.defect_category
       ORDER BY count DESC
       LIMIT 6`,
      filterParams
    );

    // 6. Top Defect Models
    const [topDefectModels] = await pool.execute(
      `SELECT p.model_name, p.model_number, COUNT(c.id) as defect_count
       FROM warranty_claims c
       JOIN product_registrations r ON c.registration_id = r.id
       JOIN products p ON r.product_id = p.id
       WHERE c.company_id = ? ${dateFilterSql}
       GROUP BY p.id, p.model_name, p.model_number
       ORDER BY defect_count DESC
       LIMIT 5`,
      filterParams
    );

    // 7. Return Reasons Breakdown
    const [returnReasons] = await pool.execute(
      `SELECT ret.return_reason, COUNT(ret.id) as count
       FROM return_requests ret
       WHERE ret.company_id = ? ${returnDateFilterSql}
       GROUP BY ret.return_reason
       ORDER BY count DESC
       LIMIT 6`,
      returnParams
    );

    // 8. Monthly Trends (Last 6 months)
    const [monthlyClaims] = await pool.execute(
      `SELECT 
        DATE_FORMAT(c.submitted_at, '%Y-%m') as month,
        COUNT(c.id) as claims_count
       FROM warranty_claims c
       WHERE c.company_id = ?
         AND c.submitted_at >= DATE_SUB(CURRENT_DATE, INTERVAL 6 MONTH)
       GROUP BY month
       ORDER BY month ASC`,
      [targetCompanyId]
    );

    const [monthlyReturns] = await pool.execute(
      `SELECT 
        DATE_FORMAT(ret.created_at, '%Y-%m') as month,
        COUNT(ret.id) as returns_count,
        COALESCE(SUM(ret.refund_amount), 0) as refund_sum
       FROM return_requests ret
       WHERE ret.company_id = ?
         AND ret.created_at >= DATE_SUB(CURRENT_DATE, INTERVAL 6 MONTH)
       GROUP BY month
       ORDER BY month ASC`,
      [targetCompanyId]
    );

    // Merge monthly trends
    const monthMap = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = d.toISOString().slice(0, 7);
      monthMap[key] = { month: key, claims: 0, returns: 0, refunds: 0 };
    }

    monthlyClaims.forEach((row) => {
      if (monthMap[row.month]) monthMap[row.month].claims = Number(row.claims_count);
    });
    monthlyReturns.forEach((row) => {
      if (monthMap[row.month]) {
        monthMap[row.month].returns = Number(row.returns_count);
        monthMap[row.month].refunds = Number(row.refund_sum);
      }
    });

    const monthlyTrends = Object.values(monthMap);

    res.json({
      success: true,
      data: {
        company,
        kpis: {
          total_registrations: Number(regKpis[0]?.total_registrations || 0),
          verified_registrations: Number(regKpis[0]?.verified_registrations || 0),
          pending_audits: Number(regKpis[0]?.pending_audits || 0),
          flagged_registrations: Number(regKpis[0]?.flagged_registrations || 0),
          total_claims: totalClaimsCount,
          pending_claims: Number(claimKpis[0]?.pending_claims || 0),
          approved_claims: approvedClaimsCount,
          rejected_claims: rejectedClaimsCount,
          resolved_claims: Number(claimKpis[0]?.resolved_claims || 0),
          approval_ratio: approvalRatio,
          avg_resolution_days: Number(claimKpis[0]?.avg_resolution_days || 0),
          total_returns: Number(returnKpis[0]?.total_returns || 0),
          approved_returns: Number(returnKpis[0]?.approved_returns || 0),
          rejected_returns: Number(returnKpis[0]?.rejected_returns || 0),
          refund_processed_returns: Number(returnKpis[0]?.refund_processed_returns || 0),
          total_refunds_recorded: Number(returnKpis[0]?.total_refunds_recorded || 0),
        },
        defect_categories: defectCategories,
        top_defect_models: topDefectModels,
        return_reasons: returnReasons,
        monthly_trends: monthlyTrends,
      },
    });
  } catch (error) {
    console.error('Error fetching company intelligence:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve company intelligence analytics.' });
  }
};

// 3. Platform Admin Global Analytics
export const getAdminPlatformAnalytics = async (req, res) => {
  try {
    const { startDate, endDate, company_id } = req.query;

    let dateFilterSql = '';
    const dateParams = [];
    if (startDate) {
      dateFilterSql += ' AND created_at >= ?';
      dateParams.push(startDate);
    }
    if (endDate) {
      dateFilterSql += ' AND created_at <= ?';
      dateParams.push(endDate);
    }

    // Platform Overview KPIs
    const [userKpis] = await pool.execute(`SELECT COUNT(*) as total_customers FROM users WHERE role = 'customer'`);
    const [companyKpis] = await pool.execute(`SELECT COUNT(*) as total_companies FROM companies`);
    const [productKpis] = await pool.execute(`SELECT COUNT(*) as total_products FROM products`);
    const [regKpis] = await pool.execute(`SELECT COUNT(*) as total_registrations FROM product_registrations`);
    const [claimKpis] = await pool.execute(`SELECT COUNT(*) as total_claims FROM warranty_claims`);
    const [returnKpis] = await pool.execute(
      `SELECT 
        COUNT(*) as total_returns,
        COALESCE(SUM(CASE WHEN status = 'refund_processed' THEN refund_amount ELSE 0 END), 0) as total_refunds_disbursed
       FROM return_requests`
    );
    const [disputeKpis] = await pool.execute(
      `SELECT 
        COUNT(*) as total_disputes,
        SUM(CASE WHEN status IN ('pending_arbitration', 'under_investigation') THEN 1 ELSE 0 END) as pending_disputes,
        SUM(CASE WHEN status = 'ruling_issued' THEN 1 ELSE 0 END) as ruled_disputes
       FROM dispute_escalations`
    );

    // Company Performance Comparisons
    const [companyComparisons] = await pool.execute(
      `SELECT 
        c.id, c.company_name, c.logo_url,
        (SELECT COUNT(*) FROM products p WHERE p.company_id = c.id) as product_count,
        (SELECT COUNT(*) FROM product_registrations r JOIN products p ON r.product_id = p.id WHERE p.company_id = c.id) as registration_count,
        (SELECT COUNT(*) FROM warranty_claims cl WHERE cl.company_id = c.id) as claim_count,
        (SELECT COUNT(*) FROM warranty_claims cl WHERE cl.company_id = c.id AND cl.status IN ('approved', 'in_repair', 'resolved')) as approved_claims,
        (SELECT COUNT(*) FROM return_requests ret WHERE ret.company_id = c.id) as return_count,
        (SELECT COALESCE(SUM(ret.refund_amount), 0) FROM return_requests ret WHERE ret.company_id = c.id AND ret.status = 'refund_processed') as total_refunded
       FROM companies c
       ORDER BY claim_count DESC`
    );

    // Platform Monthly Trends
    const [monthlyClaims] = await pool.execute(
      `SELECT DATE_FORMAT(submitted_at, '%Y-%m') as month, COUNT(*) as count
       FROM warranty_claims
       WHERE submitted_at >= DATE_SUB(CURRENT_DATE, INTERVAL 6 MONTH)
       GROUP BY month ORDER BY month ASC`
    );

    const [monthlyReturns] = await pool.execute(
      `SELECT DATE_FORMAT(created_at, '%Y-%m') as month, COUNT(*) as count, COALESCE(SUM(refund_amount), 0) as refund_sum
       FROM return_requests
       WHERE created_at >= DATE_SUB(CURRENT_DATE, INTERVAL 6 MONTH)
       GROUP BY month ORDER BY month ASC`
    );

    const [monthlyDisputes] = await pool.execute(
      `SELECT DATE_FORMAT(escalated_at, '%Y-%m') as month, COUNT(*) as count
       FROM dispute_escalations
       WHERE escalated_at >= DATE_SUB(CURRENT_DATE, INTERVAL 6 MONTH)
       GROUP BY month ORDER BY month ASC`
    );

    const monthMap = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = d.toISOString().slice(0, 7);
      monthMap[key] = { month: key, claims: 0, returns: 0, disputes: 0, refunds: 0 };
    }

    monthlyClaims.forEach((r) => {
      if (monthMap[r.month]) monthMap[r.month].claims = Number(r.count);
    });
    monthlyReturns.forEach((r) => {
      if (monthMap[r.month]) {
        monthMap[r.month].returns = Number(r.count);
        monthMap[r.month].refunds = Number(r.refund_sum);
      }
    });
    monthlyDisputes.forEach((r) => {
      if (monthMap[r.month]) monthMap[r.month].disputes = Number(r.count);
    });

    const monthlyTrends = Object.values(monthMap);

    // Platform Defect Category Distribution
    const [defectDistribution] = await pool.execute(
      `SELECT defect_category, COUNT(*) as count
       FROM warranty_claims
       GROUP BY defect_category
       ORDER BY count DESC
       LIMIT 6`
    );

    // Dispute Ruling Distribution
    const [rulingDistribution] = await pool.execute(
      `SELECT ruling_decision, COUNT(*) as count
       FROM dispute_escalations
       WHERE ruling_decision != 'none'
       GROUP BY ruling_decision`
    );

    res.json({
      success: true,
      data: {
        kpis: {
          total_customers: Number(userKpis[0]?.total_customers || 0),
          total_companies: Number(companyKpis[0]?.total_companies || 0),
          total_products: Number(productKpis[0]?.total_products || 0),
          total_registrations: Number(regKpis[0]?.total_registrations || 0),
          total_claims: Number(claimKpis[0]?.total_claims || 0),
          total_returns: Number(returnKpis[0]?.total_returns || 0),
          total_disputes: Number(disputeKpis[0]?.total_disputes || 0),
          pending_disputes: Number(disputeKpis[0]?.pending_disputes || 0),
          ruled_disputes: Number(disputeKpis[0]?.ruled_disputes || 0),
          total_refunds_disbursed: Number(returnKpis[0]?.total_refunds_disbursed || 0),
        },
        company_comparisons: companyComparisons,
        monthly_trends: monthlyTrends,
        defect_distribution: defectDistribution,
        ruling_distribution: rulingDistribution,
      },
    });
  } catch (error) {
    console.error('Error fetching admin platform analytics:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve admin analytics.' });
  }
};

// 4. Downloadable PDF Report Generator (PDFKit)
export const exportAnalyticsPDF = async (req, res) => {
  try {
    const userRole = req.user.role;
    const userId = req.user.id;
    let companyId = null;

    if (userRole === 'company_staff') {
      const [staff] = await pool.execute('SELECT company_id FROM company_staff WHERE user_id = ?', [userId]);
      if (staff.length === 0) {
        return res.status(403).json({ success: false, message: 'Staff member is not assigned to a company.' });
      }
      companyId = staff[0].company_id;
    } else if (userRole === 'admin') {
      companyId = req.query.company_id ? Number(req.query.company_id) : null;
    } else if (userRole === 'customer') {
      // Customer Personal Vault Summary PDF
      const [regs] = await pool.execute(
        `SELECT r.id, r.serial_number, r.purchase_date, r.warranty_start_date, r.warranty_end_date, r.verification_status,
                p.model_name, c.company_name
         FROM product_registrations r
         JOIN products p ON r.product_id = p.id
         JOIN companies c ON p.company_id = c.id
         WHERE r.user_id = ? ORDER BY r.created_at DESC`,
        [userId]
      );

      const [claims] = await pool.execute(
        `SELECT c.claim_number, c.defect_title, c.defect_category, c.status, c.submitted_at, p.model_name
         FROM warranty_claims c
         JOIN product_registrations r ON c.registration_id = r.id
         JOIN products p ON r.product_id = p.id
         WHERE c.user_id = ? ORDER BY c.submitted_at DESC`,
        [userId]
      );

      const [returns] = await pool.execute(
        `SELECT ret.return_number, ret.return_reason, ret.status, ret.refund_amount, ret.refund_reference, p.model_name
         FROM return_requests ret
         JOIN product_registrations r ON ret.registration_id = r.id
         JOIN products p ON r.product_id = p.id
         WHERE ret.user_id = ? ORDER BY ret.created_at DESC`,
        [userId]
      );

      const doc = new PDFDocument({ margin: 45, size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="ReturnIQ_Vault_Summary_${new Date().toISOString().slice(0, 10)}.pdf"`
      );
      doc.pipe(res);

      const brandColor = '#4338CA';
      const textColor = '#0F172A';
      const subtextColor = '#475569';

      // Header
      doc.fillColor(brandColor).fontSize(20).font('Helvetica-Bold').text('ReturnIQ Personal Warranty Vault', 45, 45);
      doc.fillColor(subtextColor).fontSize(10).font('Helvetica').text('Digital Product Registrations & Warranty Claims Ledger', 45, 70);
      doc.moveTo(45, 90).lineTo(550, 90).strokeColor('#E2E8F0').lineWidth(1).stroke();

      // Meta
      doc.fillColor(textColor).fontSize(12).font('Helvetica-Bold').text(`Account: ${req.user.full_name}`, 45, 105);
      doc.fillColor(subtextColor).fontSize(9).font('Helvetica');
      doc.text(`Email: ${req.user.email} | Phone: ${req.user.phone_number || 'N/A'}`, 45, 125);
      doc.text(`Exported: ${new Date().toLocaleString()}`, 45, 140);

      // KPI boxes
      doc.fillColor(brandColor).fontSize(13).font('Helvetica-Bold').text('Summary Overview', 45, 165);
      const startY = 185;
      const boxWidth = 155;
      const boxHeight = 50;

      const activeCount = regs.filter(
        (r) => new Date(r.warranty_end_date) >= new Date() && r.verification_status !== 'flagged'
      ).length;
      const totalRefunds = returns.reduce(
        (acc, cur) => acc + (cur.status === 'refund_processed' ? Number(cur.refund_amount || 0) : 0),
        0
      );

      const kpiBoxes = [
        { label: 'Registered Devices', value: String(regs.length) },
        { label: 'Active Warranties', value: String(activeCount) },
        { label: 'Warranty Claims', value: String(claims.length) },
        { label: 'Return Requests', value: String(returns.length) },
        { label: 'Total Refunds Received', value: `$${totalRefunds.toFixed(2)}` },
        { label: 'Account Standing', value: 'Verified' },
      ];

      kpiBoxes.forEach((kpi, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const x = 45 + col * (boxWidth + 15);
        const y = startY + row * (boxHeight + 12);
        doc.rect(x, y, boxWidth, boxHeight).fillColor('#F8FAFC').fill();
        doc.rect(x, y, boxWidth, boxHeight).strokeColor('#E2E8F0').lineWidth(1).stroke();
        doc.fillColor(subtextColor).fontSize(8).font('Helvetica-Bold').text(kpi.label.toUpperCase(), x + 10, y + 10);
        doc.fillColor(brandColor).fontSize(14).font('Helvetica-Bold').text(kpi.value, x + 10, y + 25);
      });

      // Registered Products Table
      let curY = 320;
      doc.fillColor(brandColor).fontSize(12).font('Helvetica-Bold').text('Registered Products in Vault', 45, curY);
      curY += 18;
      doc.rect(45, curY, 505, 20).fillColor('#EEF2F6').fill();
      doc.fillColor(textColor).fontSize(8).font('Helvetica-Bold');
      doc.text('Product & Brand', 55, curY + 6);
      doc.text('Serial Number', 230, curY + 6);
      doc.text('Warranty Expiry', 370, curY + 6);
      doc.text('Status', 480, curY + 6);

      curY += 24;
      if (regs.length === 0) {
        doc.fillColor(subtextColor).fontSize(8).font('Helvetica').text('No registered products found in your vault.', 55, curY);
        curY += 20;
      } else {
        regs.slice(0, 6).forEach((r) => {
          doc.fillColor(textColor).fontSize(8).font('Helvetica');
          doc.text(`${r.model_name} (${r.company_name})`, 55, curY, { width: 170 });
          doc.text(r.serial_number, 230, curY);
          doc.text(new Date(r.warranty_end_date).toLocaleDateString(), 370, curY);
          doc.text(r.verification_status, 480, curY);
          doc.moveTo(45, curY + 12).lineTo(550, curY + 12).strokeColor('#F1F5F9').lineWidth(0.5).stroke();
          curY += 18;
        });
      }

      // Claims & Returns Table
      curY += 15;
      doc.fillColor(brandColor).fontSize(12).font('Helvetica-Bold').text('Recent Warranty Claims & Returns', 45, curY);
      curY += 18;
      doc.rect(45, curY, 505, 20).fillColor('#EEF2F6').fill();
      doc.fillColor(textColor).fontSize(8).font('Helvetica-Bold');
      doc.text('Tracking Code', 55, curY + 6);
      doc.text('Product / Defect', 180, curY + 6);
      doc.text('Type', 360, curY + 6);
      doc.text('Status', 460, curY + 6);

      curY += 24;
      const combinedHistory = [
        ...claims.map((c) => ({ code: c.claim_number, title: c.defect_title, type: 'Warranty Claim', status: c.status })),
        ...returns.map((r) => ({ code: r.return_number, title: r.return_reason, type: 'Return Request', status: r.status })),
      ].slice(0, 6);

      if (combinedHistory.length === 0) {
        doc.fillColor(subtextColor).fontSize(8).font('Helvetica').text('No claims or returns recorded.', 55, curY);
      } else {
        combinedHistory.forEach((item) => {
          doc.fillColor(textColor).fontSize(8).font('Helvetica');
          doc.text(item.code, 55, curY);
          doc.text(item.title, 180, curY, { width: 170 });
          doc.text(item.type, 360, curY);
          doc.text(item.status.replace('_', ' '), 460, curY);
          doc.moveTo(45, curY + 12).lineTo(550, curY + 12).strokeColor('#F1F5F9').lineWidth(0.5).stroke();
          curY += 18;
        });
      }

      // Footer
      doc.fontSize(8).fillColor('#94A3B8').font('Helvetica');
      doc.text('ReturnIQ Platform • Consumer Digital Warranty Ledger • Confidential', 45, 760, {
        align: 'center',
        width: 505,
      });

      doc.end();
      return;
    }

    // Fetch Target Title & Data
    let reportTitle = 'ReturnIQ Platform Global Analytics Report';
    let companyName = 'All Participating Brands';

    if (companyId) {
      const [comps] = await pool.execute('SELECT company_name FROM companies WHERE id = ?', [companyId]);
      if (comps.length > 0) {
        companyName = comps[0].company_name;
        reportTitle = `${companyName} - Intelligence & Warranty Audit Report`;
      }
    }

    // Fetch aggregate statistics for the PDF
    const claimQuery = companyId
      ? `SELECT 
          COUNT(*) as total_claims,
          SUM(CASE WHEN status IN ('approved', 'resolved', 'in_repair') THEN 1 ELSE 0 END) as approved_claims,
          SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_claims,
          ROUND(AVG(CASE WHEN resolved_at IS NOT NULL THEN GREATEST(1, DATEDIFF(resolved_at, submitted_at)) ELSE NULL END), 1) as avg_resolution_days
         FROM warranty_claims WHERE company_id = ?`
      : `SELECT 
          COUNT(*) as total_claims,
          SUM(CASE WHEN status IN ('approved', 'resolved', 'in_repair') THEN 1 ELSE 0 END) as approved_claims,
          SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_claims,
          ROUND(AVG(CASE WHEN resolved_at IS NOT NULL THEN GREATEST(1, DATEDIFF(resolved_at, submitted_at)) ELSE NULL END), 1) as avg_resolution_days
         FROM warranty_claims`;

    const [claimsData] = await pool.execute(claimQuery, companyId ? [companyId] : []);
    const claimStats = claimsData[0] || {};

    const returnQuery = companyId
      ? `SELECT 
          COUNT(*) as total_returns,
          SUM(CASE WHEN status = 'refund_processed' THEN 1 ELSE 0 END) as refunded_returns,
          COALESCE(SUM(CASE WHEN status = 'refund_processed' THEN refund_amount ELSE 0 END), 0) as total_refunds
         FROM return_requests WHERE company_id = ?`
      : `SELECT 
          COUNT(*) as total_returns,
          SUM(CASE WHEN status = 'refund_processed' THEN 1 ELSE 0 END) as refunded_returns,
          COALESCE(SUM(CASE WHEN status = 'refund_processed' THEN refund_amount ELSE 0 END), 0) as total_refunds
         FROM return_requests`;

    const [returnsData] = await pool.execute(returnQuery, companyId ? [companyId] : []);
    const returnStats = returnsData[0] || {};

    // Defect categories
    const defectQuery = companyId
      ? `SELECT defect_category, COUNT(*) as count FROM warranty_claims WHERE company_id = ? GROUP BY defect_category ORDER BY count DESC LIMIT 5`
      : `SELECT defect_category, COUNT(*) as count FROM warranty_claims GROUP BY defect_category ORDER BY count DESC LIMIT 5`;

    const [defectRows] = await pool.execute(defectQuery, companyId ? [companyId] : []);

    // Create PDF Document
    const doc = new PDFDocument({ margin: 45, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ReturnIQ_Report_${new Date().toISOString().slice(0, 10)}.pdf"`
    );

    doc.pipe(res);

    // Color Palette: ReturnIQ Navy / Indigo Styling
    const brandColor = '#4338CA'; // Indigo
    const textColor = '#0F172A'; // Slate 900
    const subtextColor = '#475569'; // Slate 600

    // Header & Logo text
    doc.fillColor(brandColor).fontSize(20).font('Helvetica-Bold').text('ReturnIQ Intelligence Report', 45, 45);
    doc.fillColor(subtextColor).fontSize(10).font('Helvetica').text('Warranty Vault & Product Lifecycle Analytics', 45, 70);

    doc.moveTo(45, 90).lineTo(550, 90).strokeColor('#E2E8F0').lineWidth(1).stroke();

    // Report Meta
    doc.fillColor(textColor).fontSize(12).font('Helvetica-Bold').text(reportTitle, 45, 105);
    doc.fillColor(subtextColor).fontSize(9).font('Helvetica');
    doc.text(`Scope: ${companyName}`, 45, 125);
    doc.text(`Generated Date: ${new Date().toLocaleString()}`, 45, 140);
    doc.text(`Generated By: ${req.user.full_name} (${req.user.role})`, 45, 155);

    // KPI Summary Section
    doc.fillColor(brandColor).fontSize(13).font('Helvetica-Bold').text('Key Performance Indicators (KPIs)', 45, 185);

    const startY = 210;
    const boxWidth = 155;
    const boxHeight = 55;

    // Draw KPI Grid (2x3)
    const kpiBoxes = [
      { label: 'Total Warranty Claims', value: String(claimStats.total_claims || 0) },
      { label: 'Approved Claims', value: String(claimStats.approved_claims || 0) },
      { label: 'Rejected Claims', value: String(claimStats.rejected_claims || 0) },
      { label: 'Total Returns', value: String(returnStats.total_returns || 0) },
      { label: 'Total Refunds Disbursed', value: `$${Number(returnStats.total_refunds || 0).toFixed(2)}` },
      { label: 'Avg Resolution Time', value: `${claimStats.avg_resolution_days || '0'} Days` },
    ];

    kpiBoxes.forEach((kpi, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 45 + col * (boxWidth + 15);
      const y = startY + row * (boxHeight + 15);

      // Background box
      doc.rect(x, y, boxWidth, boxHeight).fillColor('#F8FAFC').fill();
      doc.rect(x, y, boxWidth, boxHeight).strokeColor('#E2E8F0').lineWidth(1).stroke();

      // Text
      doc.fillColor(subtextColor).fontSize(8).font('Helvetica-Bold').text(kpi.label.toUpperCase(), x + 10, y + 10);
      doc.fillColor(brandColor).fontSize(16).font('Helvetica-Bold').text(kpi.value, x + 10, y + 25);
    });

    // Defect Frequency Table
    const tableTop = 365;
    doc.fillColor(brandColor).fontSize(13).font('Helvetica-Bold').text('Most Common Defect Categories', 45, tableTop);

    // Table Header
    doc.rect(45, tableTop + 20, 505, 22).fillColor('#EEF2F6').fill();
    doc.fillColor(textColor).fontSize(9).font('Helvetica-Bold');
    doc.text('Defect Category', 55, tableTop + 26);
    doc.text('Total Claims Count', 320, tableTop + 26);
    doc.text('Impact Share (%)', 440, tableTop + 26);

    let curY = tableTop + 45;
    const totalClaimCount = Number(claimStats.total_claims) || 1;

    if (defectRows.length === 0) {
      doc.fillColor(subtextColor).fontSize(9).font('Helvetica').text('No recorded defect records for the selected scope.', 55, curY);
      curY += 20;
    } else {
      defectRows.forEach((row, i) => {
        const count = Number(row.count);
        const percent = ((count / totalClaimCount) * 100).toFixed(1);

        doc.fillColor(textColor).fontSize(9).font('Helvetica');
        doc.text(row.defect_category, 55, curY);
        doc.text(String(count), 320, curY);
        doc.text(`${percent}%`, 440, curY);

        doc.moveTo(45, curY + 14).lineTo(550, curY + 14).strokeColor('#F1F5F9').lineWidth(0.5).stroke();
        curY += 22;
      });
    }

    // Financial & Compliance Summary
    curY += 25;
    doc.fillColor(brandColor).fontSize(13).font('Helvetica-Bold').text('Financial Authorization & Disbursals', 45, curY);
    curY += 20;
    doc.rect(45, curY, 505, 55).fillColor('#F8FAFC').fill();
    doc.rect(45, curY, 505, 55).strokeColor('#E2E8F0').lineWidth(1).stroke();

    doc.fillColor(textColor).fontSize(9).font('Helvetica');
    doc.text(`Total Authorized Return Disbursals: $${Number(returnStats.total_refunds || 0).toFixed(2)} across ${returnStats.refunded_returns || 0} approved refunds.`, 55, curY + 12);
    doc.fillColor(subtextColor).fontSize(8).font('Helvetica-Oblique');
    doc.text('Compliance Note: ReturnIQ logs external payment transaction references and manages authorization ledgers; actual financial disbursements are executed through participating banking rails and merchant processors.', 55, curY + 30, { width: 480 });

    // Footer
    doc.fontSize(8).fillColor('#94A3B8').font('Helvetica');
    doc.text('ReturnIQ Platform • Proprietary Digital Ledger & Warranty Pipeline • Confidential', 45, 760, {
      align: 'center',
      width: 505,
    });

    doc.end();
  } catch (error) {
    console.error('Error generating analytics PDF:', error);
    res.status(500).json({ success: false, message: 'Failed to generate PDF report.' });
  }
};
