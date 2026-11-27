# ReturnIQ: User Workflows & Process Models

## 1. Overview

This document formalizes the primary end-to-end workflows of ReturnIQ, with primary emphasis on the **Warranty-First Claim Model**, supplemented by **Returns & Refunds**, **Communication & Escalation**, and **State Lifecycle Transitions**.

---

## 2. Customer Warranty Claim Workflow (Primary Engine)

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant UI as ReturnIQ Frontend (React)
    participant API as ReturnIQ API (Express)
    participant DB as MySQL 9 (InnoDB)
    participant CDN as Cloudinary Media Storage
    actor S as Company Staff
    actor A as ReturnIQ Admin

    %% Product Registration
    Note over C,CDN: Step 1: Product Registration & Warranty Activation
    C->>UI: Input Serial No, Order ID, Purchase Date & Upload Invoice
    UI->>API: POST /api/registrations (Multipart Form with Invoice File)
    API->>CDN: Stream Invoice PDF/Image
    CDN-->>API: Return Secure HTTPS URL & Public ID
    API->>DB: Query Product Default Warranty Months
    API->>DB: INSERT into product_registrations (Calculate warranty_end_date)
    DB-->>API: Registration Confirmed
    API-->>UI: Display Active Warranty Dashboard & Expiry Date

    %% Defect Occurs & Claim Initiated
    Note over C,S: Step 2: Defect Reporting & Eligibility Validation
    C->>UI: Select Registered Product -> Click 'Claim Warranty'
    UI->>API: GET /api/registrations/:id/warranty-status
    API->>DB: Check if CURRENT_DATE <= warranty_end_date
    alt Warranty Expired
        API-->>UI: Return HTTP 400 (Warranty Expired - Paid Repair Option)
    else Warranty Active
        API-->>UI: Confirm Eligible (Provide Defect Submission Form)
    end

    %% Evidence Upload & Claim Submission
    C->>UI: Select Defect Category, Describe Symptoms & Attach Photos/Videos
    UI->>API: POST /api/warranty-claims (Payload + Media Files)
    API->>CDN: Upload Defect Evidence Files
    CDN-->>API: Return Evidence Secure URLs
    API->>DB: INSERT into warranty_claims (status = 'submitted')
    API->>DB: INSERT into claim_evidences (URLs, File Types)
    API->>DB: INSERT into notifications (Notify Company Staff)
    DB-->>API: Claim Created (CLM-YYYYMMDD-XXXX)
    API-->>UI: Return Claim Number & Tracking Link

    %% Company Review & Fulfillment
    Note over S,C: Step 3: Company Evaluation & Fulfillment Tracking
    S->>UI: Log in to Company Staff Portal
    UI->>API: GET /api/company/claims (Filter: submitted)
    API->>DB: SELECT claims with attached evidence URLs
    DB-->>API: Return Claim Dataset
    API-->>UI: Render Claim Details & Embedded Media
    
    S->>UI: Select Decision (Approve / Reject / Request More Info)
    alt Request More Info
        S->>UI: Submit inquiry message
        UI->>API: POST /api/warranty-claims/:id/messages
        API->>DB: INSERT into claim_messages
        API->>DB: UPDATE status = 'more_info_required'
        API-->>UI: Notify Customer to reply
    else Claim Approved
        S->>UI: Approve Claim & Select Resolution (Repair / Replacement / Credit)
        UI->>API: PATCH /api/warranty-claims/:id/status (approved, resolution_type)
        API->>DB: UPDATE warranty_claims
        API->>DB: INSERT notification for Customer
        API-->>UI: Confirmation

        %% Repair Tracking
        S->>UI: Update Logistics (Item Received -> Repaired -> Dispatched)
        UI->>API: PATCH /api/warranty-claims/:id/logistics-status
        API->>DB: UPDATE status = 'in_repair' -> 'replacement_dispatched' -> 'resolved'
        API-->>C: Customer receives real-time progress notifications
    else Claim Rejected
        S->>UI: Reject Claim (Input Formal Rejection Reason)
        UI->>API: PATCH /api/warranty-claims/:id/status (rejected, notes)
        API->>DB: UPDATE warranty_claims
        API-->>C: Customer receives Rejection Notice
        Note over C,A: Optional: Customer triggers Dispute Escalation
    end
```

---

## 3. Product Return & Refund Workflow (Short-Term Window)

```mermaid
flowchart TD
    Start([Customer Initiates Return]) --> CheckOrder[Verify Order ID & Product]
    CheckOrder --> CalcDays{Days since Purchase <= Return Window?}
    
    CalcDays -- No (e.g. > 14/30 Days) --> RejectReturn[Return Window Expired]
    RejectReturn --> OfferWarranty[System Recommends: File Warranty Claim Instead]
    
    CalcDays -- Yes --> SelectReason[Select Return Reason & Declare Item Condition]
    SelectReason --> UploadItemPhoto[Upload Condition Photos to Cloudinary]
    UploadItemPhoto --> SubmitReturn[Submit Return Request]
    
    SubmitReturn --> StaffReview{Company Staff Review}
    StaffReview -- Disapproved --> RejectNotice[Return Request Rejected with Reason]
    
    StaffReview -- Approved --> GenLabel[Generate Return Shipping Label]
    GenLabel --> CustomerShips[Customer Dispatches Package]
    CustomerShips --> WarehouseCheck{Physical Warehouse Inspection}
    
    WarehouseCheck -- Condition Mismatch --> DeductOrReject[Partial Refund or Item Returned to Sender]
    WarehouseCheck -- Verified Like-New --> ProcessRefund[Approve Refund in DB]
    ProcessRefund --> NotifyCustomer([Customer Notified: Refund Issued via Original Payment])
```

---

## 4. Customer-Company Communication & Dispute Escalation Workflow

```mermaid
flowchart TD
    subgraph DirectChat["Level 1: Threaded Direct Communication"]
        InitMsg[Customer or Staff Posts Message on Claim] --> StoreMsg[Stored in claim_messages]
        StoreMsg --> NotifOther[System Alerts Recipient via Notification]
        NotifOther --> RespMsg[Recipient Responds with Clarifications / Evidence]
    end

    subgraph EscalationTrigger["Escalation Trigger"]
        RespMsg --> CheckSat{Dispute Unresolved or Claim Stalled > 5 Days?}
        CheckSat -- Resolved --> CloseClaim[Claim Resolved Normally]
        CheckSat -- Unresolved / Disputed --> Escalate[Customer Clicks 'Escalate to ReturnIQ Admin']
    end

    subgraph AdminArbitration["Level 2: Platform Admin Arbitration"]
        Escalate --> AdminReview[Admin Inspects Audit Log, Media, Messages & Terms]
        AdminReview --> AdminDecision{Admin Ruling}
        AdminDecision -- In Favor of Customer --> MandateCompany[Mandate Company Action: Repair / Replace / Refund]
        AdminDecision -- In Favor of Company --> UpholdRejection[Uphold Company Decision: Dismiss Escalation]
        AdminDecision -- Compromise --> PartialRuling[Issue Partial Credit / Goodwill Voucher]
        MandateCompany --> UpdateDB[Update claim_escalations & warranty_claims]
        UpholdRejection --> UpdateDB
        PartialRuling --> UpdateDB
        UpdateDB --> FinalClose([Binding Decision Communicated to Both Parties])
    end
```

---

## 5. State Machine Lifecycle Models

### 5.1 Warranty Claim State Lifecycle
```
 [DRAFT] 
    │
    ▼
 [SUBMITTED] ───────────────► [REJECTED] ───► [ESCALATED_TO_ADMIN]
    │                               ▲               │
    ▼                               │               ▼
 [UNDER_REVIEW] ────────────────────┘       [ADMIN_ARBITRATED]
    │       ▲                                       │
    │       └── [MORE_INFO_REQUIRED]                ▼
    ▼                                            [CLOSED]
 [APPROVED]
    │
    ├───────────────┬────────────────────────┐
    ▼               ▼                        ▼
[IN_REPAIR]   [REPLACEMENT_DISPATCHED]   [STORE_CREDIT_ISSUED]
    │               │                        │
    └───────────────┴────────────────────────┘
                    │
                    ▼
               [RESOLVED]
                    │
                    ▼
                 [CLOSED]
```

### 5.2 Product Return State Lifecycle
```
 [REQUESTED] ───► [REJECTED]
      │
      ▼
  [APPROVED]
      │
      ▼
 [ITEM_SHIPPED]
      │
      ▼
[ITEM_INSPECTED]
      │
      ▼
[REFUND_PROCESSED] ───► [COMPLETED]
```
