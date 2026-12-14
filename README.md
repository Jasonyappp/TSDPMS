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
| 2 | User accounts, offence categories, record / search / update offences, change history (`audit_log`), API tests | ✅ Done |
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
    └── tests/                  Jest + Supertest API tests (npm test)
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
npm run db:migrate   # creates the 13 tables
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
| Staff (Department of Security) | staff.security@tsdpms.test | S2001 |
| Security Guard | guard@tsdpms.test | G3001 |
| Student | student1@tsdpms.test | 24WMR00001 |
| Student | student2@tsdpms.test | 24WMR00002 |

The offence categories, departments and amounts in the seed data are placeholders until they are confirmed.

## Database scripts (run inside `server/`)

| Command | What it does |
| --- | --- |
| `npm run db:migrate` | Runs new migrations |
| `npm run db:seed` | Runs seeders that have not run yet |
| `npm run db:reset` | Drops the whole database and rebuilds the tables and demo data (all data is lost) |
| `npm test` | Runs the automated API tests (see below) |

To change a table, create a **new** migration (`npx sequelize-cli migration:generate --name add-xxx`) instead of editing an old one, then update the model in `src/models/`.

## Automated tests

The API tests use [Jest](https://jestjs.io/) and [Supertest](https://github.com/ladjs/supertest) and live in `server/tests/`:

| File | Covers |
| --- | --- |
| `auth.test.js` | Login with email / Student ID / Staff ID, wrong password, `/auth/me`, role checks |
| `users.test.js` | UC02 Manage User: create, duplicates, validation, role change, deactivate, reset password, history |
| `categories.test.js` | UC03 Manage Offence: create, duplicates, validation, inactive categories, guard view, history |
| `offences.test.js` | UC06 Record Offence and UC04 Search and Update Offence Record, including the alternative flows and history |

Run them inside `server/` with MySQL running:

```bash
npm test
```

The tests use a **separate database**, `<DB_NAME>_test` (e.g. `tsdpms_test`), which they drop and rebuild
(migrations + demo seed data) at the start of every run, so your development data is never touched.
The MySQL user in `server/.env` needs permission to create that database.

## Change history (`audit_log`)

Every change to a user account, an offence category or an offence is saved in the `audit_log` table,
in the same transaction as the change: who made it, when, the action (`CREATE`, `UPDATE`, `ACTIVATE`,
`DEACTIVATE`, `RESET_PASSWORD`), the old and new value of each changed field, and the reason given.
Passwords are never logged. The offence detail page shows this history as a timeline.
Offences saved before the table existed have no "Recorded" entry; their history starts with the next change.

## API

| Method | Endpoint | Description | Roles |
| --- | --- | --- | --- |
| GET | /api/health | Server check | Public |
| POST | /api/auth/login | Log in with email/ID and password, returns JWT | Public |
| GET | /api/auth/me | Current user profile | All logged-in |
| GET | /api/users?search=&role=&status=&page=&pageSize= | List and search user accounts | Admin |
| GET | /api/users/:id | One user account with its profile | Admin |
| POST | /api/users | Create an account and its student/staff profile, email a temporary password | Admin |
| PUT | /api/users/:id | Update name, email, role (Staff ↔ Guard only) and profile | Admin |
| PATCH | /api/users/:id/status | Activate or deactivate an account | Admin |
| POST | /api/users/:id/reset-password | Email a new temporary password | Admin |
| GET | /api/users/:id/history | Change history of an account | Admin |
| GET | /api/categories?includeInactive=true | List offence categories (inactive ones for Admin only) | Admin, Staff, Guard |
| GET | /api/categories/:id | One offence category | Admin, Staff, Guard |
| POST | /api/categories | Add an offence category | Admin |
| PUT | /api/categories/:id | Update an offence category | Admin |
| PATCH | /api/categories/:id/status | Activate or deactivate a category | Admin |
| GET | /api/students?id=&plate= | Find a student by Student ID or approved vehicle plate, with previous offences | Staff, Guard |
| POST | /api/offences | Record an offence (guards: Department of Security categories only) | Staff, Guard |
| GET | /api/offences?search=&category_id=&semester=&offence_status=&penalty_status=&date_from=&date_to=&pending= | Search and filter offences | Admin, Staff, Guard (own) |
| GET | /api/offences/semesters | Semesters that have offences (filter options) | Admin, Staff, Guard |
| GET | /api/offences/:id | Offence details, with `can_edit` | Admin, Staff, Guard (own) |
| PUT | /api/offences/:id | Update an offence with a reason; staff only for their own department | Admin, Staff |
| GET | /api/offences/:id/history | Change history of an offence, oldest first, with category names | Admin, Staff, Guard (own) |

Notes:

- A Student ID or Staff ID cannot be changed after the account is created, because offence records point to it.
- Changing a category only affects offences recorded afterwards; each offence keeps its own penalty.
- An offence recorded by plate number with no approved vehicle registration is saved without a student
  ("Pending Identification") and nobody is notified until it is linked (UC10, Sprint 3).
- A paid penalty cannot be changed. The status of an offence under appeal is set by the appeal (Sprint 3).
- Recording or updating an offence adds a notification for the student (shown in the student portal in Sprint 3).
- The semester (e.g. `2026/27 S1`) is worked out from the offence date in `server/src/utils/semester.js`.
  The calendar there (S1 = July–December, S2 = January–June) is a placeholder until the official TAR UMT calendar is confirmed.
- Faculties and departments are chosen from the official TAR UMT list in `server/src/constants/organisation.js`
  (copied in `client/src/constants/organisation.js`; keep both the same). The database stores the code, e.g. `FOCS`, `DOS`.
- A student's programme is chosen from the programmes of the chosen faculty, listed in `server/src/constants/programmes.js`
  (copied in `client/src/constants/programmes.js`; keep both the same).

### Emails

Emails (temporary passwords) are sent with Nodemailer using the `SMTP_*` settings in `server/.env`.
While `SMTP_HOST` is empty, nothing is sent: the email is printed in the server console, and the
temporary password is also shown once to the administrator on the User Accounts page.

Protect a new route with the middleware:

```js
const { authenticate, authorize } = require('../middleware/auth');
router.get('/', authenticate, authorize('ADMIN', 'STAFF'), controller.list);
```

## Environment variables

Secrets (database password, JWT secret, Stripe keys, SMTP password) live only in `.env` files, which are git-ignored.
Copy each `.env.example` to `.env` and fill in your own values. Never commit a real `.env`.
