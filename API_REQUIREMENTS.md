# ReturnIQ: REST API Specifications & Contracts

## 1. API Architecture & Standards

### 1.1 Base URL & Content Types
- **Base Endpoint:** `http://localhost:5001/api` (or configured `PORT`)
- **Transport:** HTTP/1.1 with JSON payloads (`Content-Type: application/json`).
- **File Uploads:** `multipart/form-data` with fields + file stream for invoices and evidence.
- **Authentication Header:** `Authorization: Bearer <JWT_TOKEN>`

### 1.2 Standard Response Envelopes

**Success Response (HTTP 200 / 201):**
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... }
}
```

**Error Response (HTTP 400 / 401 / 403 / 404 / 409 / 500):**
```json
{
  "success": false,
  "error": {
    "code": "WARRANTY_EXPIRED",
    "message": "The product warranty expired on 2025-10-15. Standard claims cannot be filed."
  }
}
```

---

## 2. API Endpoint Matrix

### 2.1 Authentication & Profile (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user account (Customer by default) |
| `POST` | `/api/auth/login` | Public | Authenticate user & receive JWT token |
| `GET` | `/api/auth/me` | Authenticated | Retrieve authenticated user profile and roles |
| `PUT` | `/api/auth/profile` | Authenticated | Update user name, phone number, or preferences |

#### Sample: `POST /api/auth/login`
```json
// Request Body
{
  "email": "customer@example.com",
  "password": "SecurePassword123!"
}

// Response Body (200 OK)
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "fullName": "Koushik Naik",
      "email": "customer@example.com",
      "role": "customer"
    }
  }
}
```

---

### 2.2 Product Catalog & Companies (`/api/companies`, `/api/products`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/companies` | Authenticated | List all participating brand companies |
| `GET` | `/api/companies/:id` | Authenticated | Get company profile, support contact, and logo |
| `POST` | `/api/companies` | Admin | Register a new participating company in ReturnIQ |
| `GET` | `/api/products` | Authenticated | Browse/search product catalog with warranty terms |
| `POST` | `/api/products` | Staff / Admin | Add product model, default warranty months, return window |

---

### 2.3 Product & Warranty Registration (`/api/registrations`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/registrations` | Customer | Register product with serial number & invoice upload |
| `GET` | `/api/registrations/my` | Customer | Retrieve all products registered by current customer |
| `GET` | `/api/registrations/:id` | Customer / Staff | Get registration details & calculated warranty dates |
| `GET` | `/api/registrations/verify-serial/:serial` | Staff / Admin | Check registration status and prior history of a serial number |

#### Sample: `POST /api/registrations` (Multipart Form)
- **Form Fields:** `productId=3`, `serialNumber="SN-APPLE-M4-98721"`, `orderId="ORD-2026-9912"`, `purchaseDate="2026-05-10"`
- **File Attachment:** `invoice` (PDF/Image, max 10MB)

```json
// Response Body (201 Created)
{
  "success": true,
  "message": "Product successfully registered with verified warranty",
  "data": {
    "registrationId": 14,
    "productName": "MacBook Pro M4 16GB",
    "serialNumber": "SN-APPLE-M4-98721",
    "purchaseDate": "2026-05-10",
    "warrantyMonths": 24,
    "warrantyStartDate": "2026-05-10",
    "warrantyEndDate": "2028-05-10",
    "warrantyStatus": "ACTIVE",
    "daysRemaining": 534,
    "invoiceUrl": "https://res.cloudinary.com/returniq/image/upload/v1/invoices/inv_98721.pdf"
  }
}
```

---

### 2.4 Warranty Claims Engine (`/api/warranty-claims`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/warranty-claims` | Customer | File a warranty claim with defect details and media |
| `GET` | `/api/warranty-claims` | Authenticated | List claims (filtered by user or company or status) |
| `GET` | `/api/warranty-claims/:id` | Authenticated | Get claim details, evidence files, and resolution |
| `PATCH`| `/api/warranty-claims/:id/status`| Staff / Admin | Approve, reject, or update resolution pathway |
| `POST` | `/api/warranty-claims/:id/evidence`| Customer / Staff | Upload additional defect photos or diagnostic logs |

#### Sample: `POST /api/warranty-claims` (Multipart Form)
- **Form Fields:** `registrationId=14`, `defectCategory="Display Malfunction"`, `defectDescription="Vertical pink line appears on screen after 20 minutes of usage."`
- **File Attachments:** `evidenceFiles` (Multiple images/videos)

```json
// Response Body (201 Created)
{
  "success": true,
  "message": "Warranty claim submitted successfully",
  "data": {
    "claimNumber": "CLM-20261122-8314",
    "status": "submitted",
    "defectCategory": "Display Malfunction",
    "evidenceCount": 2,
    "companyNotified": "Apple Inc.",
    "submittedAt": "2026-11-22T16:25:00Z"
  }
}
```

---

### 2.5 Product Returns & Refunds (`/api/returns`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/returns` | Customer | Request short-term return within return window |
| `GET` | `/api/returns` | Authenticated | List returns (filtered by user or company) |
| `GET` | `/api/returns/:id` | Authenticated | View return request status & inspection notes |
| `PATCH`| `/api/returns/:id/status` | Staff / Admin | Authorize return, verify receipt, process refund |

---

### 2.6 Threaded Communication & Messaging (`/api/warranty-claims/:id/messages`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/warranty-claims/:id/messages` | Customer / Staff / Admin | Fetch full message thread for a claim |
| `POST` | `/api/warranty-claims/:id/messages` | Customer / Staff / Admin | Post a new message with optional attachment |

---

### 2.7 Dispute Escalations (`/api/escalations`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/escalations` | Customer | Escalate an unresolved or rejected claim to Admin |
| `GET` | `/api/escalations` | Admin | Review all pending customer disputes |
| `PATCH`| `/api/escalations/:id/arbitrate` | Admin | Render binding arbitration decision and mandate resolution |

---

### 2.8 Analytics & Reporting (`/api/analytics`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/analytics/defects` | Staff / Admin | Defect breakdown by category, product model, and frequency |
| `GET` | `/api/analytics/resolution-times` | Staff / Admin | Average claim turnaround time (SLA tracking) |
| `GET` | `/api/analytics/return-rates` | Staff / Admin | Return frequency vs. warranty claims comparison |
| `GET` | `/api/analytics/customer-summary`| Customer | Personal warranty dashboard and asset health summary |
