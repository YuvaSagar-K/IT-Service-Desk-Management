# Enterprise IT Service Desk & Asset Management System

A centralized, full-stack IT Service Desk & Asset Management platform with three role-based portals (**Administrator**, **Employee**, and **IT Support**), built with React, Vite, Tailwind CSS, Node.js, Express, and PostgreSQL.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, Lucide React
- **Backend:** Node.js, Express.js (MVC architecture), JWT, bcrypt, express-validator
- **Database:** PostgreSQL (`node-postgres` / `pg`)

---

## Project Structure

```text
├── backend/
│   ├── src/
│   │   ├── controllers/     # Request handlers (auth, employees, tickets, assets, dashboard, notifications)
│   │   ├── db/
│   │   │   ├── migrations/  # SQL schema migrations
│   │   │   ├── migrate.js   # Idempotent migration runner
│   │   │   ├── pool.js      # PostgreSQL connection pool
│   │   │   └── seed.js      # Development seed data
│   │   ├── middleware/      # JWT auth, RBAC, validation, error handling
│   │   ├── routes/          # Express route definitions
│   │   ├── utils/           # AppError, asyncHandler, auditLogger, pagination
│   │   ├── validators/      # express-validator schemas
│   │   ├── app.js           # Express application setup
│   │   └── server.js        # Server entrypoint
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client with JWT & 401 interceptors
│   │   ├── components/      # Reusable layout, tables, modals, badges, charts
│   │   ├── context/         # AuthContext & ToastContext
│   │   ├── pages/           # Admin, Employee, and IT Support portals
│   │   ├── App.jsx          # Role-protected routes
│   │   └── index.css        # Antigravity-inspired dark theme tokens
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## Setup Instructions

### 1. Database Setup (PostgreSQL)

Create a PostgreSQL database (default name: `it_service_desk`):

```sql
CREATE DATABASE it_service_desk;
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your PostgreSQL credentials and a strong JWT_SECRET
npm install
npm run migrate
npm run seed
npm run dev
```

The API server runs on `http://localhost:5000`.

### 3. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The React app runs on `http://localhost:5173`.

---

## Development Seed Accounts

Default password for all seeded development accounts (override via `SEED_DEMO_PASSWORD` in `.env` before running `npm run seed`): `Demo@12345`

| Role | Email |
|------|-------|
| Administrator | `admin@servicedesk.local` |
| IT Support | `support1@servicedesk.local` / `support2@servicedesk.local` |
| Employee | `employee1@servicedesk.local` / `employee2@servicedesk.local` / `employee3@servicedesk.local` |

---

## REST API Documentation

All protected endpoints require `Authorization: Bearer <token>`.

### Authentication (`/api/auth`)
- `POST /api/auth/login` — Authenticate with email & password, returns JWT and user profile.
- `POST /api/auth/logout` — Logs user logout in audit logs.
- `GET /api/auth/me` — Returns current authenticated user profile.
- `PATCH /api/auth/profile` — Updates permitted profile fields (`full_name`, `phone`).

### Employees & Support Staff (`/api/employees`)
- `GET /api/employees/departments` — List all departments.
- `GET /api/employees` — List employees (Admin/IT Support; supports `search`, `department_id`, `status`, `role`, `page`, `limit`).
- `GET /api/employees/support-staff` — List IT support technicians with active/resolved workload counts.
- `GET /api/employees/:id` — Get employee details.
- `POST /api/employees` — Create employee/support/admin account (Admin only).
- `PATCH /api/employees/:id` — Update employee details (Admin only).
- `PATCH /api/employees/:id/status` — Activate or deactivate account (Admin only).

### Tickets (`/api/tickets`)
- `GET /api/tickets` — List tickets scoped by role (`search`, `status`, `priority`, `category`, `scope`, `page`, `limit`).
- `GET /api/tickets/:id` — Get ticket details, comments, and activity history (RBAC-enforced).
- `POST /api/tickets` — Create a new support ticket.
- `PATCH /api/tickets/:id` — Update ticket status, priority (Admin), or resolution notes.
- `POST /api/tickets/:id/assign` — Assign ticket to technician (Admin) or self-assign (IT Support).
- `POST /api/tickets/:id/comments` — Add public or internal IT comment.

### IT Assets & Allocations (`/api/assets`)
- `GET /api/assets/my-assets` — View assets allocated to the logged-in employee.
- `GET /api/assets` — List asset inventory (`search`, `category`, `status`, `page`, `limit`).
- `GET /api/assets/:id` — Get asset details and allocation history.
- `POST /api/assets` — Register new IT asset (Admin/IT Support).
- `PATCH /api/assets/:id` — Update asset details (Admin/IT Support).
- `POST /api/assets/:id/allocate` — Allocate an `Available` asset to an employee (transactional).
- `GET /api/assets/allocations` — List asset allocations.
- `POST /api/assets/allocations/:allocationId/return` — Process asset return and update condition/status (transactional).

### Dashboards, Reports, Notifications & Audit Logs
- `GET /api/dashboard/admin` — Admin KPIs, chart data, and recent tickets.
- `GET /api/dashboard/employee` — Employee KPIs and recent tickets.
- `GET /api/dashboard/support` — IT Support queue metrics and priority tickets.
- `GET /api/dashboard/reports` — Ticket status, technician performance, employee tickets, asset allocations, available assets, and monthly trend reports.
- `GET /api/notifications` — List current user notifications and unread count.
- `PATCH /api/notifications/:id/read` & `PATCH /api/notifications/read-all` — Mark notifications read.
- `GET /api/audit-logs` — Paginated audit logs (Admin only).
