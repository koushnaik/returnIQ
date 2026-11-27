-- 003_create_warranty_claims_and_evidence.sql
-- ReturnIQ Milestone 3: Warranty Claims, Evidence Storage, and Status History

-- 1. Warranty Claims Table
CREATE TABLE IF NOT EXISTS warranty_claims (
  id INT AUTO_INCREMENT PRIMARY KEY,
  claim_number VARCHAR(50) NOT NULL UNIQUE,
  registration_id INT NOT NULL,
  user_id INT NOT NULL,
  company_id INT NOT NULL,
  defect_title VARCHAR(200) NOT NULL,
  defect_category VARCHAR(100) NOT NULL,
  defect_description TEXT NOT NULL,
  issue_started_date DATE NOT NULL,
  troubleshooting_attempted TEXT NULL,
  status ENUM(
    'submitted',
    'under_review',
    'more_info_required',
    'approved',
    'rejected',
    'in_repair',
    'replacement_dispatched',
    'resolved',
    'closed'
  ) NOT NULL DEFAULT 'submitted',
  resolution_type ENUM('repair', 'replacement', 'refund_store_credit', 'none') NOT NULL DEFAULT 'none',
  decision_notes TEXT NULL,
  action_required_notes TEXT NULL,
  customer_reply_notes TEXT NULL,
  current_logistics_status VARCHAR(100) DEFAULT 'WAITING_FOR_SHIPMENT',
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (registration_id) REFERENCES product_registrations(id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT,
  INDEX idx_claims_number (claim_number),
  INDEX idx_claims_reg (registration_id),
  INDEX idx_claims_user (user_id),
  INDEX idx_claims_company (company_id),
  INDEX idx_claims_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Claim Evidences Table (Cloudinary Asset Pointers)
CREATE TABLE IF NOT EXISTS claim_evidences (
  id INT AUTO_INCREMENT PRIMARY KEY,
  claim_id INT NOT NULL,
  file_url VARCHAR(500) NOT NULL,
  cloudinary_public_id VARCHAR(150) NOT NULL,
  file_type ENUM('image', 'video', 'document') NOT NULL,
  file_name VARCHAR(255) NULL,
  caption VARCHAR(255) NULL,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (claim_id) REFERENCES warranty_claims(id) ON DELETE CASCADE,
  INDEX idx_evidence_claim (claim_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Claim Status History Table (Audit Trail)
CREATE TABLE IF NOT EXISTS claim_status_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  claim_id INT NOT NULL,
  previous_status VARCHAR(50) NULL,
  new_status VARCHAR(50) NOT NULL,
  changed_by_user_id INT NOT NULL,
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (claim_id) REFERENCES warranty_claims(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_history_claim (claim_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Claim Messages Table (Direct Customer-Company Clarifications)
CREATE TABLE IF NOT EXISTS claim_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  claim_id INT NOT NULL,
  sender_id INT NOT NULL,
  message_body TEXT NOT NULL,
  attachment_url VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (claim_id) REFERENCES warranty_claims(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_messages_claim (claim_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
