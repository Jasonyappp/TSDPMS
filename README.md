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
| Auth | JWT, bcrypt |
| File upload | Multer |
| Payment | Stripe Checkout (test mode) |
| Email | Nodemailer (SMTP) |
| Reports | Chart.js, PDFKit, ExcelJS |

## Project structure

```
TSDPMS/
├── client/   # React + Vite frontend
└── server/   # Node.js + Express REST API
```

## Getting started

### Prerequisites

- Node.js (LTS)
- MySQL 8
- A Stripe account in test mode

### Backend

```bash
cd server
cp .env.example .env    # then fill in your own values
npm install
npm run dev
```

### Frontend

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

## Environment variables

Secrets (database password, JWT secret, Stripe keys, SMTP password) live only in `.env` files, which are git-ignored.
Copy each `.env.example` to `.env` and fill in your own values. Never commit a real `.env`.
