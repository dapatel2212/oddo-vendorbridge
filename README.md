# VendorBridge ERP

> **Procurement & Vendor Management ERP** — A full-stack Django + React application that digitizes and streamlines end-to-end procurement workflows for organizations.

---

## 📋 Table of Contents
- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [User Roles](#user-roles)
- [Procurement Workflow](#procurement-workflow)
- [Project Structure](#project-structure)
- [Setup & Installation](#setup--installation)
- [API Reference](#api-reference)
- [Default Credentials](#default-credentials)

---

## Overview

VendorBridge centralizes procurement operations — from vendor registration through RFQ creation, quotation submission, approval workflows, purchase order generation, and invoice management — all in one secure, role-aware platform.

**Key Design Goals:**
- Proper ERP architecture with reusable modules
- Role-based secure workflows
- Intuitive UI/UX with real-time status tracking
- Full audit trail for all procurement actions

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Django 5, Django REST Framework, SimpleJWT |
| **Frontend** | React 18, Vite, TanStack Query, React Hook Form |
| **Database** | SQLite (dev) / PostgreSQL (prod) |
| **Styling** | Tailwind CSS |
| **Auth** | JWT (access + refresh tokens, blacklist on logout) |
| **PDF** | WeasyPrint (Linux/Mac) / `window.print()` fallback on Windows |
| **Charts** | Recharts |

---

## Features

### Authentication
- Email + password login with JWT
- Role-based access control
- Forgot password flow
- User registration with role assignment

### Dashboard
- Role-specific stats cards
- Pending approvals, active RFQs, recent POs/invoices
- Vendor portal: my quotations, POs, invoices
- Quick actions

### Vendor Management
- Register vendors with GST details and category
- Status tracking (active/inactive)
- Search & filter

### RFQ (Request for Quotation)
- Create with line items, quantities, deadlines
- Assign specific vendors
- Publish → Close lifecycle

### Quotation Management
- Vendors submit pricing per line item
- Add custom items beyond RFQ scope
- Draft & submission states
- Side-by-side comparison with star ratings
- Lowest price highlighting

### Approval Workflow
- Structured approve/reject with remarks
- Auto-generates PO on approval
- Visual workflow timeline

### Purchase Orders
- Auto-generated PO number
- GST calculation (18%)
- Invoice generation

### Invoice Management
- PDF download / print fallback
- Email to vendor
- Status tracking

### Reports & Analytics
- Monthly spend trend
- Spend by category
- Top vendors ranking
- CSV export

### Notifications
- Bell icon with live activity feed
- Color-coded by entity type

### Admin: User Management
- List/search all users
- Change roles, activate/deactivate accounts

---

## User Roles

| Role | Capabilities |
|------|-------------|
| **Admin** | Full access + user management + analytics |
| **Officer** | Create RFQs, compare quotations, generate POs/invoices |
| **Approver** | Approve/reject quotations, monitor workflows |
| **Vendor** | Browse RFQs, submit quotations, track POs/invoices |

---

## Procurement Workflow

```
1. Officer creates RFQ (title, items, deadline, vendor assignment)
2. Officer publishes & sends RFQ to assigned vendors
3. Vendor submits quotation (pricing + delivery timeline)
4. Officer compares quotations side-by-side
5. Approval workflow initiated → Approver reviews
6. Approved → Purchase Order auto-generated
7. Officer generates Invoice from PO
8. Invoice emailed to vendor / downloaded as PDF
9. All steps tracked in Activity Log + Notifications
```

---

## Project Structure

```
VenB/
├── vendorbridge/          # Django project settings
├── core/                  # Main Django app
│   ├── models/            # All domain models
│   ├── views/             # API views per domain
│   ├── serializers/       # DRF serializers
│   ├── urls/              # URL routing
│   └── utils/             # permissions, pdf, email, po utils
└── frontend/
    └── src/
        ├── components/    # ui/, layout/, error/
        ├── hooks/         # Data fetching hooks per domain
        ├── pages/         # All page components
        ├── store/         # Zustand auth store
        ├── lib/           # api.js (Axios), formatters.js
        └── router/        # React Router config
```

---

## Setup & Installation

### Backend

```bash
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data   # Load demo data
python manage.py runserver   # http://127.0.0.1:8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev                  # http://localhost:5173
```

---

## API Reference

### Auth
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/v1/auth/login/` | Public |
| POST | `/api/v1/auth/register/` | Public |
| POST | `/api/v1/auth/logout/` | Authenticated |
| GET/PUT | `/api/v1/auth/profile/` | Authenticated |

### Core Endpoints
| Resource | Base URL | Roles |
|----------|----------|-------|
| Vendors | `/api/v1/vendors/` | Admin, Officer |
| RFQs | `/api/v1/rfqs/` | All |
| Quotations | `/api/v1/quotations/` | All |
| Approvals | `/api/v1/approvals/` | Officer, Approver, Admin |
| Purchase Orders | `/api/v1/purchase-orders/` | Admin, Officer |
| Invoices | `/api/v1/invoices/` | Admin, Officer, Vendor |
| Reports | `/api/v1/reports/` | Admin, Officer, Approver |
| Users | `/api/v1/users/` | Admin only |
| Activity | `/api/v1/activity/` | Authenticated |

---

## Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@vendorbridge.com` | `Admin123!` |
| Officer | `officer@vendorbridge.com` | `Officer123!` |
| Approver | `approver@vendorbridge.com` | `Approver123!` |
| Vendor 1 | `raj@infra.com` | `Vendor123!` |
| Vendor 2 | `anil@techsupplies.com` | `Vendor123!` |

---

## Notes

- **PDF**: WeasyPrint requires GTK/Pango (Linux/Mac). On Windows, falls back to `window.print()` automatically.
- **Email**: Configure `EMAIL_*` in `settings.py` for production SMTP. Default uses console backend.
- **JWT**: Access token = 60min, Refresh = 7 days.
- **Database**: SQLite for dev. Switch to PostgreSQL for production.
