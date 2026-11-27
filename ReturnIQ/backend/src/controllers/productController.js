import pool from '../config/db.js';

export const getProducts = async (req, res) => {
  try {
    const { search, category, company_id } = req.query;

    let query = `
      SELECT 
        p.id, p.company_id, p.model_name, p.model_number, p.category,
        p.description, p.default_warranty_months, p.return_window_days, p.image_url,
        p.created_at,
        c.company_name, c.logo_url as company_logo, c.support_email, c.support_phone
      FROM products p
      JOIN companies c ON p.company_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ` AND (p.model_name LIKE ? OR p.model_number LIKE ? OR c.company_name LIKE ? OR p.category LIKE ?)`;
      const searchPattern = `%${search.trim()}%`;
      params.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }

    if (category) {
      query += ` AND p.category = ?`;
      params.push(category.trim());
    }

    if (company_id) {
      query += ` AND p.company_id = ?`;
      params.push(Number(company_id));
    }

    query += ` ORDER BY c.company_name ASC, p.model_name ASC`;

    const [products] = await pool.execute(query, params);

    res.json({
      success: true,
      message: 'Product catalogue retrieved successfully',
      data: products,
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve products' });
  }
};

export const getProductById = async (req, res) => {
  try {
    const productId = Number(req.params.id);

    const [rows] = await pool.execute(
      `SELECT 
        p.*, 
        c.company_name, c.logo_url as company_logo, c.support_email, c.support_phone
      FROM products p
      JOIN companies c ON p.company_id = c.id
      WHERE p.id = ?`,
      [productId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error('Error fetching product details:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve product details' });
  }
};

export const createProduct = async (req, res) => {
  try {
    const {
      company_id,
      model_name,
      model_number,
      category,
      description,
      default_warranty_months,
      return_window_days,
      image_url,
    } = req.body;

    if (!company_id || !model_name || !model_number || !category) {
      return res.status(400).json({
        success: false,
        message: 'Company ID, model name, model number, and category are required fields',
      });
    }

    // Role-based boundary: Company staff can only create products for their assigned company
    if (req.user.role === 'company_staff') {
      const [staffCheck] = await pool.execute(
        'SELECT company_id FROM company_staff WHERE user_id = ?',
        [req.user.id]
      );
      if (staffCheck.length === 0 || staffCheck[0].company_id !== Number(company_id)) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You are not authorized to create products for this company',
        });
      }
    }

    // Check unique model number
    const [existing] = await pool.execute('SELECT id FROM products WHERE model_number = ?', [
      model_number.trim(),
    ]);
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'A product with this model number already exists',
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO products (
        company_id, model_name, model_number, category, description,
        default_warranty_months, return_window_days, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(company_id),
        model_name.trim(),
        model_number.trim(),
        category.trim(),
        description ? description.trim() : null,
        Number(default_warranty_months) || 12,
        Number(return_window_days) || 14,
        image_url || null,
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Product created successfully in catalogue',
      data: {
        id: result.insertId,
        model_name,
        model_number,
        category,
      },
    });
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ success: false, message: 'Failed to create product' });
  }
};
