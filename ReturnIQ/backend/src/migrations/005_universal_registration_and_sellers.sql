-- 005_universal_registration_and_sellers.sql
-- ReturnIQ Milestone Enhancement: Universal Product Registration, Purchase Details, Sellers, and Manufacturer Info

-- 1. Create Normalized Purchase Sellers Table
CREATE TABLE IF NOT EXISTS purchase_sellers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  seller_name VARCHAR(150) NOT NULL,
  seller_type ENUM('online_marketplace', 'brand_store', 'retail_chain', 'local_store', 'other') NOT NULL DEFAULT 'other',
  platform_name VARCHAR(100) NULL,
  business_email VARCHAR(150) NULL,
  contact_number VARCHAR(25) NULL,
  business_address TEXT NULL,
  gstin VARCHAR(30) NULL,
  website_url VARCHAR(255) NULL,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sellers_name (seller_name),
  INDEX idx_sellers_platform (platform_name),
  INDEX idx_sellers_type (seller_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
