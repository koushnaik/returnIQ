-- 004_create_returns_and_escalations.sql
-- ReturnIQ Milestone 4: Returns, Refunds, and Dispute Escalations

-- 1. Product Return Requests Table
CREATE TABLE IF NOT EXISTS return_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  return_number VARCHAR(50) NOT NULL UNIQUE,
  registration_id INT NOT NULL,
  user_id INT NOT NULL,
  company_id INT NOT NULL,
  return_reason VARCHAR(150) NOT NULL,
  detailed_explanation TEXT NULL,
  item_condition ENUM('unopened', 'like_new', 'opened_defective', 'damaged') NOT NULL,
  evidence_photo_url VARCHAR(500) NULL,
  cloudinary_public_id VARCHAR(150) NULL,
  status ENUM(
    'requested',
    'approved',
    'rejected',
    'item_shipped',
    'item_received',
    'inspected',
    'refund_processed',
    'cancelled'
  ) NOT NULL DEFAULT 'requested',
  refund_amount DECIMAL(10, 2) NULL,
  refund_reference VARCHAR(100) NULL,
  decision_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  processed_at TIMESTAMP NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (registration_id) REFERENCES product_registrations(id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT,
  INDEX idx_returns_number (return_number),
  INDEX idx_returns_reg (registration_id),
  INDEX idx_returns_user (user_id),
  INDEX idx_returns_company (company_id),
  INDEX idx_returns_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Return Status History Table (Audit Trail)
CREATE TABLE IF NOT EXISTS return_status_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  return_id INT NOT NULL,
  previous_status VARCHAR(50) NULL,
  new_status VARCHAR(50) NOT NULL,
  changed_by_user_id INT NOT NULL,
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (return_id) REFERENCES return_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_return_history_return (return_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Return Messages Table (Direct Customer-Staff Return Chat)
CREATE TABLE IF NOT EXISTS return_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  return_id INT NOT NULL,
  sender_id INT NOT NULL,
  message_body TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (return_id) REFERENCES return_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_return_messages_return (return_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Dispute Escalations Table (Mediated by ReturnIQ Platform Administrators)
CREATE TABLE IF NOT EXISTS dispute_escalations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  escalation_number VARCHAR(50) NOT NULL UNIQUE,
  dispute_type ENUM('warranty_claim', 'return_request') NOT NULL,
  claim_id INT NULL,
  return_id INT NULL,
  escalated_by INT NOT NULL,
  assigned_admin_id INT NULL,
  escalation_reason TEXT NOT NULL,
  status ENUM(
    'pending_arbitration',
    'under_investigation',
    'ruling_issued',
    'dismissed'
  ) NOT NULL DEFAULT 'pending_arbitration',
  ruling_decision ENUM('favor_customer', 'favor_company', 'compromise', 'none') NOT NULL DEFAULT 'none',
  admin_notes TEXT NULL,
  escalated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (claim_id) REFERENCES warranty_claims(id) ON DELETE SET NULL,
  FOREIGN KEY (return_id) REFERENCES return_requests(id) ON DELETE SET NULL,
  FOREIGN KEY (escalated_by) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_admin_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_escalations_number (escalation_number),
  INDEX idx_escalations_claim (claim_id),
  INDEX idx_escalations_return (return_id),
  INDEX idx_escalations_user (escalated_by),
  INDEX idx_escalations_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
