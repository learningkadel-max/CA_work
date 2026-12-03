# CA Work Tracker

A CRM + Task Management + Document Management web application for a Chartered Accountant firm.
See [docs/Software_Requirements_Outline.md](docs/Software_Requirements_Outline.md) for the full requirements.

## Features

- **Three portals** — Admin, Employee (TL / Junior), Client — with role-based access
- **Client onboarding** with automatic welcome email and auto-created portal login
- **Tasks → Sub-tasks**: Admin assigns a client task to a TL (owner); TL breaks it into sub-tasks and delegates to juniors
- **Document requests**: employee marks the client with a list of required documents; client uploads them on the portal
- **Mandatory proof of completion** for every sub-task; TL reviews and completes the task only after **all** sub-tasks are done, attaching final documents
- **Recurring tasks** — weekly / monthly / quarterly / yearly tasks reappear automatically with their sub-tasks after each period
- **Real-time client visibility** of work status and **download of completed documents**
- **Predefined task templates** (GSTR-1, GSTR-3B, ITR, TDS, GST Registration, Bookkeeping, ROC, Tax Audit) with built-in sub-tasks, plus custom tasks
- Notifications, dashboards per role, employee workload, audit log, overdue tracking

## Tech Stack

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS 4 + shadcn-style components
- **Backend:** Node.js + Express (in `server/`)
- **Database:** SQLite (file at `server/data/`, auto-created; upgradeable to PostgreSQL later)
- **Auth:** JWT + bcrypt password hashing
- **Uploads:** local disk (`server/uploads/`, max 25 MB per file)
- **Email:** nodemailer — runs in LOG mode until SMTP is configured

## Getting Started

```bash
npm install
npm run dev:all
```

- Web app: http://localhost:5173
- API: http://localhost:4000 (Vite proxies `/api` to it)

### Demo logins (seeded on first run)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@cafirm.com | admin123 |
| Employee (TL) | tl@cafirm.com | employee123 |
| Employee (Junior) | junior@cafirm.com | employee123 |

> Change these passwords immediately in any real deployment.

## Configuration (environment variables)

| Variable | Purpose | Default |
|----------|---------|---------|
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Real email sending (welcome mail, alerts). Without these, emails are printed to the API console (log mode). | log mode |
| `FIRM_NAME` | Firm name used in emails | Your CA Firm |
| `PORTAL_URL` | Link included in emails | http://localhost:5173 |
| `JWT_SECRET` | Token signing secret — **set a strong value in production** | dev secret |
| `PORT` | API port | 4000 |

## Useful commands

```bash
npm run dev        # frontend only
npm run server     # API only
npm run dev:all    # both
npm run build      # production frontend build
npm run typecheck  # TypeScript check
node server/smoke-test.mjs   # end-to-end API workflow test (API must be running)
```

## Project structure

```
server/           Express API, SQLite schema/seed, email module
src/pages/        Login, Dashboard (per role), Tasks, TaskDetail, Clients, Employees, Templates, Requests
src/components/   Layout (sidebar/notifications), ui-kit (tables, modals, badges…)
src/lib/          API client, auth context, types, formatting helpers
docs/             Software requirements outline
```
