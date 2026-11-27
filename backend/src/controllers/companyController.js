import pool from '../config/db.js';

export const getCompanies = async (req, res) => {
  try {
    const [companies] = await pool.execute(
      'SELECT id, company_name, registration_code, support_email, support_phone, logo_url, is_verified, created_at FROM companies ORDER BY company_name ASC'
    );

    res.json({
      success: true,
      message: 'Companies retrieved successfully',
      data: companies,
    });
  } catch (error) {
    console.error('Error fetching companies:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve companies' });
  }
};

export const getCompanyById = async (req, res) => {
  try {
    const companyId = Number(req.params.id);
    const [rows] = await pool.execute('SELECT * FROM companies WHERE id = ?', [companyId]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error('Error fetching company:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve company details' });
  }
};

export const createCompany = async (req, res) => {
  try {
    const { company_name, registration_code, support_email, support_phone, logo_url } = req.body;

    if (!company_name || !registration_code || !support_email) {
      return res.status(400).json({
        success: false,
        message: 'Company name, registration code, and support email are required',
      });
    }

    const [existing] = await pool.execute(
      'SELECT id FROM companies WHERE registration_code = ? OR company_name = ?',
      [registration_code.trim(), company_name.trim()]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'A company with this name or registration code already exists',
      });
    }

    const [result] = await pool.execute(
      'INSERT INTO companies (company_name, registration_code, support_email, support_phone, logo_url) VALUES (?, ?, ?, ?, ?)',
      [company_name.trim(), registration_code.trim(), support_email.trim(), support_phone || null, logo_url || null]
    );

    res.status(201).json({
      success: true,
      message: 'Company registered successfully',
      data: {
        id: result.insertId,
        company_name,
        registration_code,
        support_email,
      },
    });
  } catch (error) {
    console.error('Error creating company:', error);
    res.status(500).json({ success: false, message: 'Failed to create company' });
  }
};
