# 🏥 MediNotify AI — Smart Automatic Medicine Reminder & Health Assistant

> An AI-powered medicine reminder & health-management platform built as an **MCA Final Year Major Project**.
> Users manage medications, receive automatic email/browser reminders, track adherence, upload prescriptions,
> and chat with an AI health assistant. Admins manage the entire system.

![Status](https://img.shields.io/badge/status-in--development-yellow)
![Node](https://img.shields.io/badge/node-%3E%3D20-brightgreen)

---

## ✨ Features

### 👤 User
Register/Login (JWT) · Forgot/Reset password · Profile + image upload · Medicine CRUD · Prescription upload ·
Automatic reminders (email + browser) · Mark Taken / Skip / Snooze · Reminder & medicine history ·
AI health assistant · Dashboard · Calendar · Downloadable reports.

### 🛡️ Admin
Dashboard & analytics · Manage users (add/edit/block/activate/delete) · Manage medicines & categories ·
Reminder & notification logs · AI usage stats · Reports & exports · Send notifications ·
Database backup/restore · System settings · Audit logging.

---

## 🧱 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Angular 18 (Standalone + Signals), Angular Material, Tailwind CSS, RxJS, Chart.js |
| **Backend** | Node.js, Express.js (MVC) |
| **Database** | PostgreSQL (NeonDB) |
| **ORM** | Prisma |
| **Auth** | JWT (access + refresh), bcryptjs, RBAC |
| **AI** | Google Gemini API |
| **Scheduler** | node-cron |
| **Notifications** | Nodemailer, Browser Notifications, Socket.IO (optional) |
| **Uploads** | Multer + Cloudinary |
| **CI/CD** | GitHub Actions · Vercel (client) · Render (server) · NeonDB |

---

## 📁 Monorepo Structure

```
medinotify-ai/
├── client/   # Angular 18 SPA
├── server/   # Express + Prisma API
├── docs/     # SRS, ER diagram, API docs, DB design
└── .github/  # CI workflows
```

A detailed breakdown of each folder lives in [`docs/`](./docs).

---

## 🚀 Getting Started

### Prerequisites
- Node.js **>= 20**
- npm **>= 10**
- A PostgreSQL database (free tier on [NeonDB](https://neon.tech))

### 1. Clone & install
```bash
git clone <your-repo-url>
cd medinotify-ai
npm run install:all
```

### 2. Configure environment
```bash
cp .env.example server/.env
# then edit server/.env with your real credentials
```

### 3. Set up the database (after Step 6)
```bash
npm --prefix server run prisma:migrate
npm --prefix server run prisma:seed
```

### 4. Run both apps
```bash
npm run dev
# Client → http://localhost:4200
# Server → http://localhost:5000
```

---

## 🔐 Environment Variables
All required variables are documented in [`.env.example`](./.env.example).
**Never commit your real `.env` file.**

---

## 🌿 Branching Strategy

| Branch | Purpose |
|--------|---------|
| `main` | Production-ready, deployable code |
| `develop` | Integration branch for completed features |
| `feature/*` | Individual features (e.g. `feature/auth`, `feature/medicine-module`) |

Commits follow the [Conventional Commits](https://www.conventionalcommits.org/) standard
(`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).

---

## 🗺️ Build Roadmap

| # | Module | Status |
|---|--------|--------|
| 1 | Planning & architecture | ✅ |
| 2 | Folder structure | ✅ |
| 3 | Git initialization | ✅ |
| 4 | Angular setup | ✅ |
| 5 | Node.js setup | ✅ |
| 6 | PostgreSQL + Prisma schema | ✅ |
| 7 | Authentication & RBAC | ✅ |
| 8 | User module | ✅ |
| 9 | Medicine module | ✅ |
| 10 | Reminder scheduler | ✅ |
| 11 | Notifications | ✅ |
| 12 | AI integration | ✅ |
| 13 | User dashboard | ✅ |
| 14 | Admin dashboard | ✅ |
| 15 | Reports & analytics | ✅ |
| 16 | Testing | ✅ |
| 17 | Deployment | ✅ |
| 18 | Documentation | ✅ |

---

## 👨‍💻 Author
Built as an MCA Final Year Major Project. Contributions and feedback welcome.
