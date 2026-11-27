# ReturnIQ: System Architecture Document

## 1. Architectural Overview

ReturnIQ is architected as a modern, decoupled **3-Tier Client-Server Relational System** optimized for transactional consistency, document security, and responsive analytical visualization.

```
+-----------------------------------------------------------------------------------+
|                            PRESENTATION TIER (Browser)                            |
|             React 18 SPA  |  Vite Bundler  |  Tailwind CSS  |  Recharts            |
+-----------------------------------------------------------------------------------+
                                         │  HTTPS / REST / JSON (JWT in Authorization header)
                                         ▼
+-----------------------------------------------------------------------------------+
|                            APPLICATION TIER (Node.js)                             |
|      Express.js Framework  |  Auth Middleware  |  Multer Uploads  |  Controllers   |
+-----------------------------------------------------------------------------------+
                         │                                           │
                         │ SQL Queries via Connection Pool          │ Uploads / Streams
                         ▼                                           ▼
+------------------------------------+      +---------------------------------------+
|             DATA TIER              |      |             MEDIA TIER                |
|      MySQL 9.7+ (InnoDB Engine)    |      |         Cloudinary CDN (Cloud)        |
| - Relational ACID Schema           |      | - Encrypted PDF Invoices              |
| - Foreign Key Referential Checks   |      | - Defect Images & High-Res Proofs     |
| - Composite Indexes & Pool Config  |      | - Optimized Delivery URLs             |
+------------------------------------+      +---------------------------------------+
```

---

## 2. Overall System Architecture Diagram

```mermaid
flowchart TD
    subgraph ClientLayer["Presentation Tier: Client Application (Vite + React)"]
        UI["React Single Page Application"]
        Router["React Router v6"]
        AuthContext["Auth & JWT State Context"]
        RechartsEngine["Recharts Visual Analytics Engine"]
        UI --> Router
        Router --> AuthContext
        Router --> RechartsEngine
    end

    subgraph APILayer["Application Tier: Express.js REST API"]
        Server["Express HTTP Server (:5000 / :5001)"]
        CorsMW["CORS & Body Parser Middleware"]
        AuthMW["JWT Auth & RBAC Verification Middleware"]
        UploadMW["Multer Memory Buffer Middleware"]
        
        subgraph Controllers["Controller & Business Logic Layer"]
            AuthCtrl["Auth & User Controller"]
            ProductCtrl["Product & Company Controller"]
            WarrantyCtrl["Warranty Registration Controller"]
            ClaimCtrl["Claim Management Controller"]
            ReturnCtrl["Return & Refund Controller"]
            MsgCtrl["Communication & Escalation Controller"]
            AnalyticsCtrl["Analytics & Reporting Controller"]
        end
        
        Server --> CorsMW --> AuthMW
        CorsMW --> UploadMW
        AuthMW --> Controllers
    end

    subgraph CloudServices["External Cloud Media Storage"]
        CloudinaryAPI["Cloudinary REST SDK"]
        CloudinaryCDN["Cloudinary Media CDN (Invoices, Photos, Videos)"]
        UploadMW --> CloudinaryAPI --> CloudinaryCDN
    end

    subgraph DatabaseTier["Data Tier: MySQL 9.7+ Relational Database"]
        Pool["mysql2/promise Connection Pool (10 Conns)"]
        
        subgraph Tables["Relational Schema (returniq)"]
            T_Users["users (Customer, Staff, Admin)"]
            T_Companies["companies (Simulated Manufacturers)"]
            T_Products["products (Catalog & Warranty Terms)"]
            T_Regs["product_registrations (Serials & Invoices)"]
            T_Claims["warranty_claims (Lifecycle & Resolutions)"]
            T_Evidence["claim_evidences (Cloudinary URLs)"]
            T_Returns["return_requests (Short-Term Refunds)"]
            T_Messages["claim_messages (Threaded Communication)"]
            T_Escalations["claim_escalations (Admin Disputes)"]
            T_Audit["audit_logs (Immutable System Trail)"]
            T_Notifs["notifications (Real-Time In-App Alerts)"]
        end
        
        Controllers --> Pool
        Pool --> Tables
    end

    ClientLayer <==>|RESTful JSON Requests & JWT| APILayer
    ClaimCtrl -.->|Stores Secure URL| T_Evidence
    WarrantyCtrl -.->|Stores Invoice URL| T_Regs
```

---

## 3. Technology Stack Justifications

| Technology | Layer | Justification |
| :--- | :--- | :--- |
| **MySQL 9.7+ LTS** | Database | Strict ACID guarantees, foreign key referential integrity for warranty terms, robust JSON support, and high-performance multi-table joins. |
| **Cloudinary** | Media Storage | Offloads binary BLOB data from MySQL, avoiding database bloat while delivering instant SSL-secured transformation and CDN caching for defect proofs. |
| **Node.js & Express** | Backend Runtime | Lightweight, non-blocking asynchronous I/O ideal for handling concurrent claim queries, file streaming, and connection pooling. |
| **mysql2/promise** | DB Driver | High-performance prepared statement execution with native ES module promise support and pooled connection lifecycle management. |
| **React 18 & Vite** | Frontend Framework | Ultra-fast Hot Module Replacement (HMR), component-driven UI architecture, and predictable state updates for multi-step claim wizards. |
| **Tailwind CSS** | Styling | Rapid utility-first styling, enabling responsive, accessible, dark/light contrast interfaces across mobile and desktop. |
| **Recharts** | Analytics | Native React SVG charting library delivering responsive, customizable visual reports for component failure rates and return funnels. |

---

## 4. Proposed Database Entities & Relationship Mapping

To satisfy third normal form (3NF) and ensure referential integrity, the ReturnIQ schema comprises **11 core entities**:

### Entity 1: `users`
Stores user identities, credentials, and RBAC roles across the ecosystem.
- `id` (INT, PK, Auto Increment)
- `full_name` (VARCHAR(100), NOT NULL)
- `email` (VARCHAR(150), UNIQUE, NOT NULL, Indexed)
- `password_hash` (VARCHAR(255), NOT NULL)
- `role` (ENUM('customer', 'company_staff', 'admin'), NOT NULL, DEFAULT 'customer')
- `phone_number` (VARCHAR(20), NULL)
- `is_active` (BOOLEAN, DEFAULT TRUE)
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP)
- `updated_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)

### Entity 2: `companies`
Represents participating brands and manufacturers (simulated for prototype).
- `id` (INT, PK, Auto Increment)
- `company_name` (VARCHAR(150), NOT NULL, UNIQUE)
- `registration_code` (VARCHAR(50), NOT NULL, UNIQUE)
- `support_email` (VARCHAR(150), NOT NULL)
- `support_phone` (VARCHAR(25), NULL)
- `logo_url` (VARCHAR(500), NULL)
- `is_verified` (BOOLEAN, DEFAULT TRUE)
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP)

### Entity 3: `company_staff`
Associates company staff users with their specific employer company.
- `id` (INT, PK, Auto Increment)
- `user_id` (INT, FK -> `users.id`, UNIQUE, NOT NULL)
- `company_id` (INT, FK -> `companies.id`, NOT NULL)
- `department` (VARCHAR(100), DEFAULT 'Warranty & Support')
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP)

### Entity 4: `products`
The master catalog of items manufactured or backed by participating companies.
- `id` (INT, PK, Auto Increment)
- `company_id` (INT, FK -> `companies.id`, NOT NULL)
- `model_name` (VARCHAR(150), NOT NULL)
- `model_number` (VARCHAR(100), NOT NULL, Indexed)
- `category` (VARCHAR(80), NOT NULL)
- `description` (TEXT, NULL)
- `default_warranty_months` (INT, NOT NULL, DEFAULT 12)
- `return_window_days` (INT, NOT NULL, DEFAULT 14)
- `image_url` (VARCHAR(500), NULL)
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP)

### Entity 5: `product_registrations`
The core warranty registry tying a customer purchase to a specific product serial number.
- `id` (INT, PK, Auto Increment)
- `user_id` (INT, FK -> `users.id`, NOT NULL)
- `product_id` (INT, FK -> `products.id`, NOT NULL)
- `serial_number` (VARCHAR(100), NOT NULL, Indexed)
- `order_id` (VARCHAR(100), NOT NULL)
- `purchase_date` (DATE, NOT NULL)
- `invoice_url` (VARCHAR(500), NOT NULL)
- `invoice_public_id` (VARCHAR(150), NOT NULL)
- `warranty_start_date` (DATE, NOT NULL)
- `warranty_end_date` (DATE, NOT NULL, Indexed)
- `registration_status` (ENUM('pending_verification', 'verified', 'flagged'), DEFAULT 'verified')
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP)
- *Constraint:* `UNIQUE(product_id, serial_number)` to prevent duplicate registrations.

### Entity 6: `warranty_claims`
Tracks the primary warranty claim lifecycle when a defect occurs.
- `id` (INT, PK, Auto Increment)
- `claim_number` (VARCHAR(50), UNIQUE, NOT NULL, Indexed)
- `registration_id` (INT, FK -> `product_registrations.id`, NOT NULL)
- `user_id` (INT, FK -> `users.id`, NOT NULL)
- `company_id` (INT, FK -> `companies.id`, NOT NULL)
- `defect_category` (VARCHAR(100), NOT NULL)
- `defect_description` (TEXT, NOT NULL)
- `status` (ENUM('submitted', 'under_review', 'more_info_required', 'approved', 'rejected', 'in_repair', 'replacement_dispatched', 'resolved', 'closed'), DEFAULT 'submitted')
- `resolution_type` (ENUM('repair', 'replacement', 'refund_store_credit', 'none'), DEFAULT 'none')
- `resolution_notes` (TEXT, NULL)
- `submitted_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP)
- `resolved_at` (TIMESTAMP, NULL)

### Entity 7: `claim_evidences`
Stores multimedia proof uploaded by customers to substantiate defect claims.
- `id` (INT, PK, Auto Increment)
- `claim_id` (INT, FK -> `warranty_claims.id`, NOT NULL)
- `file_url` (VARCHAR(500), NOT NULL)
- `cloudinary_public_id` (VARCHAR(150), NOT NULL)
- `file_type` (ENUM('image', 'video', 'document'), NOT NULL)
- `caption` (VARCHAR(255), NULL)
- `uploaded_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP)

### Entity 8: `return_requests`
Handles short-term retailer/merchant returns within the standard return window.
- `id` (INT, PK, Auto Increment)
- `return_number` (VARCHAR(50), UNIQUE, NOT NULL, Indexed)
- `registration_id` (INT, FK -> `product_registrations.id`, NOT NULL)
- `user_id` (INT, FK -> `users.id`, NOT NULL)
- `company_id` (INT, FK -> `companies.id`, NOT NULL)
- `return_reason` (VARCHAR(150), NOT NULL)
- `item_condition` (ENUM('unopened', 'like_new', 'opened_defective', 'damaged'), NOT NULL)
- `refund_amount` (DECIMAL(10, 2), NULL)
- `status` (ENUM('requested', 'approved', 'rejected', 'item_shipped', 'item_inspected', 'refund_processed', 'cancelled'), DEFAULT 'requested')
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP)
- `processed_at` (TIMESTAMP, NULL)

### Entity 9: `claim_messages`
Facilitates threaded conversations between customer and company staff on specific claims.
- `id` (INT, PK, Auto Increment)
- `claim_id` (INT, FK -> `warranty_claims.id`, NOT NULL)
- `sender_id` (INT, FK -> `users.id`, NOT NULL)
- `message_body` (TEXT, NOT NULL)
- `attachment_url` (VARCHAR(500), NULL)
- `is_read` (BOOLEAN, DEFAULT FALSE)
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP)

### Entity 10: `claim_escalations`
Manages formal customer disputes mediated by ReturnIQ platform administrators.
- `id` (INT, PK, Auto Increment)
- `claim_id` (INT, FK -> `warranty_claims.id`, UNIQUE, NOT NULL)
- `escalated_by` (INT, FK -> `users.id`, NOT NULL)
- `assigned_admin_id` (INT, FK -> `users.id`, NULL)
- `escalation_reason` (TEXT, NOT NULL)
- `status` (ENUM('pending_arbitration', 'under_investigation', 'ruling_issued', 'dismissed'), DEFAULT 'pending_arbitration')
- `admin_notes` (TEXT, NULL)
- `ruling_decision` (ENUM('favor_customer', 'favor_company', 'compromise', 'none'), DEFAULT 'none')
- `escalated_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP)
- `resolved_at` (TIMESTAMP, NULL)

### Entity 11: `notifications`
Provides user-level in-app notifications for claim milestones and warranty alerts.
- `id` (INT, PK, Auto Increment)
- `user_id` (INT, FK -> `users.id`, NOT NULL)
- `title` (VARCHAR(150), NOT NULL)
- `message` (TEXT, NOT NULL)
- `notification_type` (ENUM('warranty_alert', 'claim_update', 'return_update', 'message_received', 'escalation_update'), NOT NULL)
- `reference_id` (INT, NULL)
- `is_read` (BOOLEAN, DEFAULT FALSE)
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP)

---

## 5. Security & Data Protection Architecture

1. **Authentication Token Flow:** Stateless JWTs signed with HMAC-SHA256 (64-byte secret). Client injects token via `Authorization: Bearer <TOKEN>`.
2. **Access Control Layer:** Route-level middleware (`verifyToken`, `requireRole(['company_staff', 'admin'])`) checks token integrity and user authorization before hitting controller logic.
3. **Prepared Statements:** The database layer strictly uses SQL parameterization (`pool.execute('SELECT * FROM users WHERE email = ?', [email])`) preventing any SQL injection vector.
4. **Cloudinary Asset Upload Security:** Multer accepts incoming multi-part streams into memory buffers; Cloudinary SDK encrypts and uploads over HTTPS with unique folder namespaces (`returniq/invoices`, `returniq/proofs`), returning sanitized URLs.
