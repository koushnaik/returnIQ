# ReturnIQ: System Requirements Specification (SRS)

## 1. Executive Summary & Problem Statement

### 1.1 Problem Statement
In modern consumer retail and e-commerce, product return windows are strictly constrained—typically limited to 7 to 30 days post-purchase. Once this window elapses, consumers are entirely dependent on manufacturer warranties. However, the existing warranty claim ecosystem is plagued by critical friction points:
- **Disorganized Purchase Proofs:** Consumers routinely misplace paper invoices, order confirmations, or warranty cards, rendering legitimate claims unserviceable.
- **Untracked Serial Numbers:** Serial numbers and exact hardware batches are rarely indexed by buyers at purchase, causing authentication delays.
- **Opaque Claim Channels:** Manufacturers often use fragmented email queues, regional repair centers, or rigid ticketing forms with zero transparency into inspection milestones.
- **Information Asymmetry:** Customers lack instant visibility into whether a specific defect is covered, when coverage expires, or what diagnostic evidence is required.
- **Enterprise Defect Blindspots:** Manufacturers lack structured, normalized data on recurring component failures, leading to delayed recalls and repeated supply chain defects.

### 1.2 The ReturnIQ Warranty-First Vision
**ReturnIQ** is a full-stack, warranty-centric DBMS platform engineered to bridge the post-return-window gap. ReturnIQ empowers consumers to digitally register products alongside serial numbers, order IDs, and invoices immediately upon purchase. When a defect arises months or years later, ReturnIQ algorithmically validates recorded warranty eligibility, coordinates multimedia evidence submission, forwards claims directly to participating manufacturer departments, and transparently tracks the repair, replacement, or refund journey.

---

## 2. Project Objectives

1. **Centralized Digital Warranty Ledger:** Enable customers to maintain a lifetime registry of consumer products, serial numbers, proof-of-purchase documents, and real-time warranty expiration indicators.
2. **Automated Coverage & Expiry Diagnostics:** Programmatically compute warranty validity against purchase timestamps, product categories, and manufacturer rules.
3. **Structured Multimedia Claim Pipeline:** Provide guided defect reporting with mandatory photo/video upload via Cloudinary, eliminating back-and-forth diagnostic delays.
4. **Synchronized Company & Customer Portals:** Establish direct, authenticated communication channels between customers and company support/inspection engineers.
5. **Unified Return & Refund Integration:** Support traditional early-window return workflows alongside long-term warranty repairs.
6. **Data-Driven Defect Intelligence:** Generate actionable defect analytics and return behavioral insights using relational SQL queries and interactive data visualizations.

---

## 3. User Roles & Permission Matrix (RBAC)

ReturnIQ enforces strict Role-Based Access Control (RBAC) across three distinct actors:

| Module / Operation | Customer | Company Staff | ReturnIQ Administrator |
| :--- | :---: | :---: | :---: |
| **User Authentication & Profile** | Full (Own) | Full (Own) | Full (All Users) |
| **Product Registration** | Create / Read (Own) | Read (Company's Products) | Read / Audit (All) |
| **Upload Invoices & Proofs** | Create / View (Own) | View (Assigned Claims) | View / Audit |
| **File Warranty Claims** | Create / Read (Own) | Read / Manage (Company Claims) | Full Oversight |
| **Claim Status Transitions** | Cancel (Draft/Submitted) | Review / Approve / Reject / Resolve | Full Override / Arbitrate |
| **File Returns & Refunds** | Create / Read (Own) | Review / Authorize / Process | Full Oversight |
| **Threaded Claim Messaging** | Participate (Own Claims) | Participate (Assigned Claims) | Inspect / Mediate |
| **Escalate Complaints** | Initiate (Own Claims) | Respond | Arbitrate & Issue Binding Ruling |
| **Defect & Behavior Analytics** | Personal Dashboard | Company Intelligence Reports | Global Platform Analytics |
| **Manage Participating Companies**| None | Read (Own Company Profile) | Create / Update / Deactivate |
| **Audit Logs Inspection** | None | None | Full System Audit Access |

---

## 4. Functional Requirements

### FR-1: Authentication & Identity Management
- **FR-1.1:** The system shall authenticate users using email and cryptographically hashed passwords (`bcryptjs`, minimum 10 salt rounds).
- **FR-1.2:** The system shall issue stateless JSON Web Tokens (JWT) containing user ID, role, and company association upon successful login.
- **FR-1.3:** The system shall provide role-checking middleware ensuring non-authorized roles cannot access protected endpoints (HTTP 403 Forbidden).
- **FR-1.4:** The system shall support user profile updates and secure password changes.

### FR-2: Product & Warranty Registration
- **FR-2.1:** Customers shall register purchased goods by supplying: `product_id`, `serial_number`, `order_id`, `purchase_date`, and `purchase_invoice` file.
- **FR-2.2:** Invoices (PDF, PNG, JPEG) shall be validated, sanitized, and stored securely in Cloudinary, recording the secure HTTPS URL and Cloudinary public ID in MySQL.
- **FR-2.3:** The system shall calculate `warranty_end_date` dynamically by adding the product's catalog `default_warranty_months` to the `purchase_date`.
- **FR-2.4:** The system shall enforce unique serial numbers per product model to prevent duplicate registrations and fraudulent double-claims.
- **FR-2.5:** Customers shall receive real-time visual alerts indicating warranty status: `ACTIVE`, `EXPIRING_SOON` (within 30 days), or `EXPIRED`.

### FR-3: Warranty Claim Management
- **FR-3.1:** A customer shall only initiate a warranty claim against an active product registration whose `warranty_end_date >= CURRENT_DATE`.
- **FR-3.2:** If a warranty has expired, the UI shall disable standard claim creation and prompt for out-of-warranty paid repair services.
- **FR-3.3:** The claim form shall capture `defect_category` (e.g., Electrical Failure, Physical Damage, Firmware/Software, Component Wear), detailed defect symptoms, and operational conditions.
- **FR-3.4:** The claim submission shall mandate at least one supporting media proof (photo or video showing the defect) uploaded directly to Cloudinary.
- **FR-3.5:** Upon submission, the claim shall enter `SUBMITTED` status and generate an immutable tracking code (`CLM-YYYYMMDD-XXXX`).
- **FR-3.6:** Company staff shall review the claim, inspect uploaded media, and transition the status to `UNDER_REVIEW`, `APPROVED`, `REJECTED`, or `MORE_INFO_REQUIRED`.
- **FR-3.7:** For approved claims, the company shall designate a resolution pathway: `REPAIR`, `REPLACEMENT`, or `STORE_CREDIT / REFUND`.
- **FR-3.8:** The system shall track repair logistics milestones: `ITEM_SHIPPED_TO_CENTER`, `RECEIVED_AT_LAB`, `DIAGNOSTICS_COMPLETED`, `REPAIR_IN_PROGRESS`, `RETURN_DISPATCHED`, `DELIVERED`.

### FR-4: Return & Refund Management (Short-Term Window)
- **FR-4.1:** Customers shall be permitted to submit return requests if `DATEDIFF(CURRENT_DATE, purchase_date) <= product.return_window_days` (e.g., 14 or 30 days).
- **FR-4.2:** Return requests shall require item condition declaration (Unopened, Opened - Like New, Damaged on Delivery) and return justification.
- **FR-4.3:** Company staff shall authorize returns, generate return shipping labels/pickup instructions, and process refunds upon item verification.
- **FR-4.4:** The system shall track refund states: `REQUESTED`, `APPROVED`, `ITEM_RETURNED`, `REFUND_INITIATED`, `REFUND_COMPLETED`.

### FR-5: Customer-Company Communication & Escalation
- **FR-5.1:** Every active claim and return shall have an integrated, threaded communication log between the customer and assigned company staff.
- **FR-5.2:** Messages shall support text and optional file attachments (e.g., diagnostic logs, receipts).
- **FR-5.3:** If a claim is rejected or stalled without resolution for more than 5 business days, the customer shall have the right to `Escalate to ReturnIQ Admin`.
- **FR-5.4:** The ReturnIQ Administrator shall have access to the complete audit trail, evidence files, and message history to render a final binding resolution.

### FR-6: Analytics & Intelligence Engine
- **FR-6.1:** **Defect Analytics:** The system shall aggregate defect frequencies across product models, components, and production batches using SQL aggregation (`COUNT`, `GROUP BY`).
- **FR-6.2:** **Company SLA Reports:** Measure average claim resolution time, approval-to-rejection ratios, and customer satisfaction ratings.
- **FR-6.3:** **Customer Return Behavioral Analytics:** Identify anomalous return frequencies, serial number mismatches, and claim patterns to prevent return fraud.
- **FR-6.4:** **Interactive Visualizations:** Frontend Recharts dashboards displaying monthly return volume, defect categorization breakdown, and warranty expiration funnels.

---

## 5. Non-Functional Requirements (NFR)

### NFR-1: Performance & Responsiveness
- All transactional OLTP API responses shall execute in `< 150ms` under standard local network conditions.
- MySQL queries must utilize appropriate composite indexes on search predicates (`user_id`, `company_id`, `registration_id`, `status`).
- Database connections shall be managed via a persistent pool (`mysql2/promise`, 10 connections, auto-keepalive).

### NFR-2: Security & Privacy
- Zero plaintext storage of passwords; `bcryptjs` salt rounds set to 10 minimum.
- All media assets (invoices, defect videos) stored in Cloudinary via secure HTTPS tokens; only CDN URLs and public IDs stored in MySQL.
- Parameterized SQL statements used unconditionally across all DAO modules to completely eliminate SQL Injection (SQLi) vulnerabilities.
- Cross-Origin Resource Sharing (CORS) restricted to authenticated client origins.

### NFR-3: Data Integrity & Reliability
- ACID transactions used for any multi-table mutations (e.g., approving a claim and generating an audit log entry simultaneously).
- Foreign key constraints enforced with `RESTRICT` on critical parent records (e.g., preventing deletion of a product that has active registered warranties).
- UTF-8 multibyte encoding (`utf8mb4`) configured across all MySQL tables to support international character sets and symbols.

### NFR-4: Maintainability & Modularity
- Clean MVC-S architecture (Model-View-Controller-Service) separating Express route definitions, business validation, and SQL queries.
- Strong separation between static client bundle and backend REST API.
