import pool from '../config/db.js';

export const getSellers = async (req, res) => {
  try {
    const { platform, search } = req.query;

    let query = `
      SELECT id, seller_name, seller_type, platform_name, business_email, 
             contact_number, business_address, gstin, website_url, is_verified, created_at
      FROM purchase_sellers
      WHERE 1=1
    `;
    const params = [];

    if (platform && platform !== 'ALL') {
      query += ` AND (platform_name = ? OR seller_type = ?)`;
      params.push(platform, platform);
    }

    if (search) {
      query += ` AND (seller_name LIKE ? OR platform_name LIKE ? OR business_email LIKE ?)`;
      const pattern = `%${search.trim()}%`;
      params.push(pattern, pattern, pattern);
    }

    query += ` ORDER BY is_verified DESC, seller_name ASC`;

    const [sellers] = await pool.execute(query, params);

    res.json({
      success: true,
      message: 'Sellers retrieved successfully',
      data: sellers,
    });
  } catch (error) {
    console.error('Error fetching sellers:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve sellers' });
  }
};

export const getSellerById = async (req, res) => {
  try {
    const sellerId = Number(req.params.id);
    const [rows] = await pool.execute('SELECT * FROM purchase_sellers WHERE id = ?', [sellerId]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Seller not found' });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error('Error fetching seller details:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve seller details' });
  }
};
