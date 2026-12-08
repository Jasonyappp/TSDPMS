# TARUMT Student Discipline and Penalty Management System (TSDPMS)

A web-based system for recording student disciplinary offences, attaching photo/video evidence, managing penalties and appeals, and paying penalties online.

Final Year Project — Yap Khai Jie, Bachelor of Software Engineering (Honours), TARUMT.
Supervisor: Ts. Marina binti Hassan.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React (Vite), React Router, Axios, Bootstrap |
| Backend | Node.js, Express.js |
| Database | MySQL 8 with Sequelize ORM |
| Auth | JWT, bcrypt (bcryptjs) |
| File upload | Multer |
| Payment | Stripe Checkout (test mode) |
| Email | Nodemailer (SMTP) |
| Reports | Chart.js, PDFKit, ExcelJS |

## Progress

| Sprint | Scope | Status |
| --- | --- | --- |
| 1 | Environment setup, 12 database tables, login with JWT, role-based access | ✅ Done |
| 2 | User accounts, offence categories, record / search / update offences | ⏳ |
| 3 | Evidence, student portal, Stripe payment, appeals, vehicles | ⏳ |
| 4 | Student history, reports, reminders, testing | ⏳ |

## Project structure

```
TSDPMS/
├── client/                     React + Vite frontend
│   └── src/
│       ├── api/client.js       Axios instance (adds the JWT to every request)
│       ├── components/         Layout, route guard
│       ├── config/navigation.js  Menu and pages for each role (Table 4.3)
│       ├── context/AuthContext.jsx  Logged-in user
│       └── pages/              Login, dashboard, ...
└── server/                     Node.js + Express REST API
    └── src/
        ├── config/             .env loading, database settings
        ├── constants/enums.js  Roles and statuses from the data dictionary
        ├── database/
        │   ├── migrations/     Table definitions (create / change tables here)
        │   └── seeders/        Demo accounts and sample offence categories
        ├── models/             One Sequelize model per table
        ├── middleware/         authenticate, authorize(roles), validation, errors
        ├── routes/ controllers/ services/
        ├── app.js
        └── server.js
```

## Getting started

### 1. Prerequisites

- Node.js 20 or newer (`node -v`)
- MySQL 8 running locally (MySQL Workbench or XAMPP both work)

### 2. Backend

```bash
cd server
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env
```

Open `server/.env` and set at least `DB_USER`, `DB_PASSWORD` and `JWT_SECRET` (any long random string). Then:

```bash
npm run db:create    # creates the tsdpms database
npm run db:migrate   # creates the 12 tables
npm run db:seed      # adds demo accounts and offence categories
npm run dev          # API on http://localhost:5000/api
```

### 3. Frontend (in a second terminal)

```bash
cd client
npm install
copy .env.example .env
npm run dev          # app on http://localhost:5173
```

### Demo accounts (seed data, development only)

Password for every account: `Password123!`. You can log in with the email or the ID.

| Role | Email | ID |
| --- | --- | --- |
| Administrator | admin@tsdpms.test | — |
| Staff (FOCS) | staff.focs@tsdpms.test | S1001 |
| Staff (Security Department) | staff.security@tsdpms.test | S2001 |
| Security Guard | guard@tsdpms.test | G3001 |
| Student | student1@tsdpms.test | 24WMR00001 |
| Student | student2@tsdpms.test | 24WMR00002 |

The offence categories, departments and amounts in the seed data are placeholders until they are confirmed.

## Database scripts (run inside `server/`)

| Command | What it does |
| --- | --- |
| `npm run db:migrate` | Runs new migrations |
| `npm run db:seed` | Runs seeders that have not run yet |
| `npm run db:reset` | Drops everything and rebuilds the tables and demo data |

To change a table, create a **new** migration (`npx sequelize-cli migration:generate --name add-xxx`) instead of editing an old one, then update the model in `src/models/`.

## API (Sprint 1)

| Method | Endpoint | Description | Roles |
| --- | --- | --- | --- |
| GET | /api/health | Server check | Public |
| POST | /api/auth/login | Log in with email/ID and password, returns JWT | Public |
| GET | /api/auth/me | Current user profile | All logged-in |

Protect a new route with the middleware:

```js
const { authenticate, authorize } = require('../middleware/auth');
router.get('/', authenticate, authorize('ADMIN', 'STAFF'), controller.list);
```

## Environment variables

Secrets (database password, JWT secret, Stripe keys, SMTP password) live only in `.env` files, which are git-ignored.
Copy each `.env.example` to `.env` and fill in your own values. Never commit a real `.env`.
