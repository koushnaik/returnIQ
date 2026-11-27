-- =============================================================================
-- ReturnIQ — Enterprise DBMS Demonstration & Faculty Evaluation Script
-- Project: ReturnIQ (Full-Stack Product Warranty Ledger & Claims Management)
-- DBMS: MySQL 9.7+ (InnoDB Storage Engine)
-- Database Name: returniq
-- Character Set: utf8mb4 | Collation: utf8mb4_unicode_ci
-- =============================================================================
-- NOTE FOR EVALUATION:
-- This script contains read-only diagnostic, analytical, and relational queries
-- demonstrating core Database Management System (DBMS) principles:
-- 1. Metadata Inspection (DDL reflection & schema catalogues)
-- 2. Referential Integrity & Relational Joins (INNER, LEFT, Multi-Table)
-- 3. Grouped Aggregations (GROUP BY, HAVING, COUNT, SUM, AVG)
-- 4. Set Restrictions & Ordering (WHERE, ORDER BY, LIMIT)
-- 5. Nested & Correlated Subqueries
-- 6. Computed Business Logic (Date Arithmetic, DATEDIFF, CASE Expressions)
-- * Security Guarantee: All queries explicitly exclude sensitive password hashes.
-- =============================================================================

-- =============================================================================
-- SECTION 1: DATABASE SELECTION & METADATA EXPLORATION
-- Concept: Data Definition & Data Dictionary Catalogues
-- =============================================================================

-- 1.1 List all databases on this MySQL Server instance
SHOW DATABASES;

-- 1.2 Switch active session context to the ReturnIQ database
USE returniq;

-- 1.3 Verify current active database and connection user
SELECT DATABASE() AS active_database, USER() AS connected_user, VERSION() AS mysql_version;

-- 1.4 Display all 13 relational base tables implemented in ReturnIQ
SHOW FULL TABLES WHERE Table_Type = 'BASE TABLE';

-- =============================================================================
-- SECTION 2: TABLE SCHEMAS & METADATA INSPECTION (DESCRIBE)
-- Concept: Table Structure, Column Constraints, Keys, and Defaults
-- =============================================================================

-- 2.1 Users table schema (Core entity for Customers, Staff, and Admins)
DESCRIBE users;

-- 2.2 Companies table schema (Participating Brand Manufacturers / OEMs)
DESCRIBE companies;

-- 2.3 Company Staff table schema (Maps staff user to their company jurisdiction)
DESCRIBE company_staff;

-- 2.4 Products table schema (Brand hardware catalog items & default policies)
DESCRIBE products;

-- 2.5 Product Registrations table schema (Customer purchased ledger with serial tracking)
DESCRIBE product_registrations;

-- 2.6 Warranty Claims table schema (Defect claims filed by customers against registrations)
DESCRIBE warranty_claims;

-- 2.7 Claim Evidences table schema (Cloudinary multimedia evidence pointers)
DESCRIBE claim_evidences;

-- 2.8 Claim Status History table schema (Immutable audit trail of claim transitions)
DESCRIBE claim_status_history;

-- 2.9 Claim Messages table schema (Threaded customer-company inquiry communications)
DESCRIBE claim_messages;

-- 2.10 Product Return Requests table schema (Return eligibility & RMA processing)
DESCRIBE return_requests;

-- 2.11 Return Status History table schema (Lifecycle transitions for returned items)
DESCRIBE return_status_history;

-- 2.12 Return Messages table schema (Direct customer-staff messaging on return cases)
DESCRIBE return_messages;

-- 2.13 Dispute Escalations table schema (Independent platform arbitration cases)
DESCRIBE dispute_escalations;

-- =============================================================================
-- SECTION 3: DISPLAYING STORED RECORDS (SELECT PROJECTIONS)
-- Concept: Projection without revealing sensitive credentials/hashes
-- =============================================================================

-- 3.1 Display all registered users (Excludes password_hash for security)
SELECT 
    id, 
    full_name, 
    email, 
    phone_number, 
    role, 
    is_active, 
    created_at 
FROM users 
ORDER BY id ASC;

-- 3.2 Display all participating electronics manufacturers / brands
SELECT 
    id, 
    company_name, 
    registration_code, 
    support_email, 
    support_phone, 
    is_verified, 
    created_at 
FROM companies 
ORDER BY id ASC;

-- 3.3 Display all catalogue products across brands
SELECT 
    id, 
    company_id, 
    model_name, 
    model_number, 
    category, 
    default_warranty_months, 
    return_window_days, 
    created_at 
FROM products 
ORDER BY company_id ASC, id ASC;

-- 3.4 Display registered customer product devices
SELECT 
    id, 
    user_id, 
    product_id, 
    serial_number, 
    order_id, 
    purchase_date, 
    warranty_start_date, 
    warranty_end_date, 
    verification_status, 
    created_at 
FROM product_registrations 
ORDER BY id DESC;

-- 3.5 Display filed warranty claims
SELECT 
    id, 
    claim_number, 
    registration_id, 
    user_id, 
    company_id, 
    defect_title, 
    defect_category, 
    status, 
    resolution_type, 
    current_logistics_status, 
    submitted_at 
FROM warranty_claims 
ORDER BY id DESC;

-- 3.6 Display defect evidence media assets (Cloudinary URLs)
SELECT 
    id, 
    claim_id, 
    file_type, 
    file_name, 
    caption, 
    file_url, 
    uploaded_at 
FROM claim_evidences 
ORDER BY id DESC;

-- 3.7 Display return requests and refund authorizations
SELECT 
    id, 
    return_number, 
    registration_id, 
    user_id, 
    company_id, 
    return_reason, 
    item_condition, 
    status, 
    refund_amount, 
    refund_reference, 
    created_at 
FROM return_requests 
ORDER BY id DESC;

-- 3.8 Display platform dispute arbitration records
SELECT 
    id, 
    escalation_number, 
    dispute_type, 
    claim_id, 
    return_id, 
    escalated_by, 
    escalation_reason, 
    status, 
    ruling_decision 
FROM dispute_escalations 
ORDER BY id DESC;

-- =============================================================================
-- SECTION 4: RELATIONAL JOINS (INNER JOIN, LEFT JOIN, MULTI-TABLE JOIN)
-- Concept: Relational Algebra (Theta-Join, Equi-Join, Outer Join)
-- =============================================================================

-- 4.1 INNER JOIN: Customer Digital Ledger
-- Combines product registrations with the customer profile and product catalogue
SELECT 
    r.id AS registration_id,
    u.full_name AS customer_name,
    u.email AS customer_email,
    p.model_name,
    p.category,
    r.serial_number,
    r.order_id,
    r.purchase_date,
    r.verification_status
FROM product_registrations r
INNER JOIN users u ON r.user_id = u.id
INNER JOIN products p ON r.product_id = p.id
ORDER BY r.id DESC;

-- 4.2 LEFT OUTER JOIN: Products Catalogue with Registration Demand
-- Preserves all catalogue items even if no customer has purchased/registered them yet
SELECT 
    p.id AS product_id,
    p.model_name,
    p.model_number,
    c.company_name,
    p.default_warranty_months,
    COUNT(r.id) AS total_customer_registrations
FROM products p
INNER JOIN companies c ON p.company_id = c.id
LEFT JOIN product_registrations r ON p.id = r.product_id
GROUP BY p.id, p.model_name, p.model_number, c.company_name, p.default_warranty_months
ORDER BY total_customer_registrations DESC, p.id ASC;

-- 4.3 MULTIPLE-TABLE JOIN (4-Way Relational Join): Comprehensive Claim Dossier
-- Joins: warranty_claims -> users -> companies -> product_registrations -> products
SELECT 
    c.claim_number,
    u.full_name AS customer_name,
    u.email AS customer_email,
    co.company_name AS brand_manufacturer,
    p.model_name AS product_name,
    r.serial_number,
    c.defect_title,
    c.defect_category,
    c.status AS claim_status,
    c.resolution_type,
    c.current_logistics_status,
    c.submitted_at
FROM warranty_claims c
INNER JOIN users u ON c.user_id = u.id
INNER JOIN companies co ON c.company_id = co.id
INNER JOIN product_registrations r ON c.registration_id = r.id
INNER JOIN products p ON r.product_id = p.id
ORDER BY c.submitted_at DESC;

-- 4.4 MULTIPLE-TABLE JOIN: Company Staff Scope Verification
-- Demonstrates multi-tenant isolation by joining staff users to their authorized company
SELECT 
    cs.id AS staff_record_id,
    u.full_name AS staff_name,
    u.email AS staff_email,
    c.company_name AS authorized_company,
    c.registration_code,
    cs.department
FROM company_staff cs
INNER JOIN users u ON cs.user_id = u.id
INNER JOIN companies c ON cs.company_id = c.id;

-- =============================================================================
-- SECTION 5: AGGREGATIONS, GROUP BY & HAVING CLAUSES
-- Concept: Data Summarization, Set Reductions, and Aggregate Predicates
-- =============================================================================

-- 5.1 GROUP BY & COUNT: Defect Category Breakdown
-- Identifies the most common hardware/software defect types across all claims
SELECT 
    defect_category,
    COUNT(*) AS total_incidents,
    SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_count,
    SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_count,
    SUM(CASE WHEN status = 'under_review' OR status = 'submitted' THEN 1 ELSE 0 END) AS pending_count
FROM warranty_claims
GROUP BY defect_category
ORDER BY total_incidents DESC;

-- 5.2 GROUP BY, COUNT & HAVING: Company-wise Warranty Workload
-- Aggregates claim volume per company and filters via HAVING
SELECT 
    co.id AS company_id,
    co.company_name,
    COUNT(c.id) AS total_claims_received,
    SUM(CASE WHEN c.status = 'approved' THEN 1 ELSE 0 END) AS approved_claims,
    SUM(CASE WHEN c.status = 'rejected' THEN 1 ELSE 0 END) AS rejected_claims
FROM companies co
LEFT JOIN warranty_claims c ON co.id = c.company_id
GROUP BY co.id, co.company_name
HAVING total_claims_received >= 0
ORDER BY total_claims_received DESC;

-- 5.3 COUNT, SUM, AVG: Financial Refund Metrics
-- Computes totals and averages on processed customer refunds
SELECT 
    COUNT(*) AS total_returns,
    SUM(CASE WHEN status = 'refund_processed' THEN 1 ELSE 0 END) AS completed_refunds,
    COALESCE(SUM(refund_amount), 0.00) AS total_disbursed_refund_dollars,
    COALESCE(ROUND(AVG(CASE WHEN status = 'refund_processed' THEN refund_amount END), 2), 0.00) AS average_refund_amount_dollars
FROM return_requests;

-- =============================================================================
-- SECTION 6: NESTED & CORRELATED SUBQUERIES
-- Concept: Non-correlated and Correlated Subqueries, Subqueries in SELECT and WHERE
-- =============================================================================

-- 6.1 Correlated Subquery in SELECT: Customer Engagement Summary
-- Calculates per-customer counters dynamically using correlated nested subqueries
SELECT 
    u.id AS customer_id,
    u.full_name AS customer_name,
    u.email,
    (SELECT COUNT(*) 
     FROM product_registrations r 
     WHERE r.user_id = u.id) AS total_registered_devices,
    (SELECT COUNT(*) 
     FROM warranty_claims c 
     WHERE c.user_id = u.id) AS total_warranty_claims_filed,
    (SELECT COUNT(*) 
     FROM return_requests ret 
     WHERE ret.user_id = u.id) AS total_returns_requested
FROM users u
WHERE u.role = 'customer';

-- 6.2 Subquery with IN Operator: Products with Active Claims
-- Identifies products that currently have at least one active claim
SELECT 
    p.id, 
    p.model_name, 
    p.model_number, 
    p.category 
FROM products p
WHERE p.id IN (
    SELECT DISTINCT r.product_id 
    FROM product_registrations r
    INNER JOIN warranty_claims c ON r.id = c.registration_id
);

-- =============================================================================
-- SECTION 7: COMPUTED BUSINESS LOGIC & WARRANTY ENGINE CALCULATIONS
-- Concept: Date Arithmetic, DATEDIFF, DATE_ADD, and Conditional Logic
-- =============================================================================

-- 7.1 Real-Time Warranty Expiration & Days Remaining Engine
-- Calculates warranty status dynamically comparing CURRENT_DATE with warranty_end_date
SELECT 
    r.id AS registration_id,
    u.full_name AS customer_name,
    p.model_name,
    r.serial_number,
    r.purchase_date,
    r.warranty_start_date,
    r.warranty_end_date,
    DATEDIFF(r.warranty_end_date, CURRENT_DATE) AS days_remaining,
    CASE 
        WHEN r.verification_status = 'flagged' THEN 'FLAGGED_AUDIT_REQUIRED'
        WHEN CURRENT_DATE > r.warranty_end_date THEN 'EXPIRED'
        WHEN DATEDIFF(r.warranty_end_date, CURRENT_DATE) <= 30 THEN 'EXPIRING_SOON'
        ELSE 'ACTIVE'
    END AS computed_warranty_status,
    CASE 
        WHEN CURRENT_DATE <= r.warranty_end_date AND r.verification_status != 'flagged' THEN 1 
        ELSE 0 
    END AS is_eligible_for_warranty_claim
FROM product_registrations r
INNER JOIN users u ON r.user_id = u.id
INNER JOIN products p ON r.product_id = p.id
ORDER BY r.warranty_end_date ASC;

-- 7.2 Return Window Policy Eligibility Calculation
-- Computes days elapsed since purchase/delivery and compares with product return window
SELECT 
    r.id AS registration_id,
    p.model_name,
    r.serial_number,
    COALESCE(r.delivery_date, r.purchase_date) AS eligibility_base_date,
    p.return_window_days,
    DATEDIFF(CURRENT_DATE, COALESCE(r.delivery_date, r.purchase_date)) AS days_elapsed,
    (p.return_window_days - DATEDIFF(CURRENT_DATE, COALESCE(r.delivery_date, r.purchase_date))) AS days_remaining_in_return_window,
    CASE 
        WHEN DATEDIFF(CURRENT_DATE, COALESCE(r.delivery_date, r.purchase_date)) <= p.return_window_days THEN 'ELIGIBLE_FOR_RETURN'
        ELSE 'RETURN_PERIOD_EXPIRED_USE_WARRANTY'
    END AS return_eligibility_status
FROM product_registrations r
INNER JOIN products p ON r.product_id = p.id;

-- =============================================================================
-- SECTION 8: PLATFORM AUDIT TRAILS & ARBITRATION HISTORIES
-- Concept: Immutable Historical Logging and Decision Traceability
-- =============================================================================

-- 8.1 Claim State Transition Audit Trail
-- Displays chronological audit log for warranty claim status updates
SELECT 
    h.id AS audit_log_id,
    c.claim_number,
    COALESCE(h.previous_status, 'INITIAL_SUBMISSION') AS from_status,
    h.new_status AS to_status,
    u.full_name AS action_taken_by,
    u.role AS actor_role,
    h.notes AS decision_notes,
    h.created_at AS transition_timestamp
FROM claim_status_history h
INNER JOIN warranty_claims c ON h.claim_id = c.id
INNER JOIN users u ON h.changed_by_user_id = u.id
ORDER BY h.created_at DESC;

-- 8.2 Dispute Escalations with Underlying Case Resolution
-- Displays arbitrated cases and their binding platform rulings
SELECT 
    e.escalation_number,
    e.dispute_type,
    u_cust.full_name AS customer_name,
    e.escalation_reason,
    e.status AS arbitration_status,
    e.ruling_decision,
    e.admin_notes AS arbitration_findings,
    u_adm.full_name AS presiding_administrator,
    e.escalated_at,
    e.arbitrated_at
FROM dispute_escalations e
INNER JOIN users u_cust ON e.escalated_by = u_cust.id
LEFT JOIN users u_adm ON e.assigned_admin_id = u_adm.id
ORDER BY e.id DESC;

-- =============================================================================
-- END OF DEMONSTRATION SCRIPT
-- =============================================================================
