-- 002_create_catalogue_and_registrations.sql
-- ReturnIQ Milestone 2: Product Catalogue, Companies, and Warranty Registrations

-- 1. Companies Table (Participating Manufacturers & Brands)
CREATE TABLE IF NOT EXISTS companies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_name VARCHAR(150) NOT NULL UNIQUE,
  registration_code VARCHAR(50) NOT NULL UNIQUE,
  support_email VARCHAR(150) NOT NULL,
  support_phone VARCHAR(25) NULL,
  logo_url VARCHAR(500) NULL,
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Company Staff Association Table
CREATE TABLE IF NOT EXISTS company_staff (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  company_id INT NOT NULL,
  department VARCHAR(100) DEFAULT 'Warranty & Support',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT,
  INDEX idx_company_staff_company (company_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Product Catalogue Table
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  model_name VARCHAR(150) NOT NULL,
  model_number VARCHAR(100) NOT NULL,
  category VARCHAR(80) NOT NULL,
  description TEXT NULL,
  default_warranty_months INT NOT NULL DEFAULT 12,
  return_window_days INT NOT NULL DEFAULT 14,
  image_url VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT,
  INDEX idx_products_company (company_id),
  INDEX idx_products_model (model_number),
  INDEX idx_products_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Product Registrations Table (Warranty Ledger)
CREATE TABLE IF NOT EXISTS product_registrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  serial_number VARCHAR(100) NOT NULL,
  order_id VARCHAR(100) NOT NULL,
  purchase_date DATE NOT NULL,
  delivery_date DATE NULL,
  invoice_url VARCHAR(500) NOT NULL,
  invoice_public_id VARCHAR(150) NOT NULL,
  warranty_start_date DATE NOT NULL,
  warranty_end_date DATE NOT NULL,
  verification_status ENUM('pending_verification', 'verified', 'flagged') NOT NULL DEFAULT 'pending_verification',
  verification_notes TEXT NULL,
  verified_by INT NULL,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_product_serial (product_id, serial_number),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_registrations_user (user_id),
  INDEX idx_registrations_product (product_id),
  INDEX idx_registrations_serial (serial_number),
  INDEX idx_registrations_status (verification_status),
  INDEX idx_registrations_end_date (warranty_end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
