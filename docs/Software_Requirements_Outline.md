# CRM cum Task & Document Management Software
## Requirements Outline — For Chartered Accountant Firm

> **Purpose of this document:** This outline explains the complete software requirement in simple, structured language. It is intended for (a) firm partners/admin to verify nothing is missed, and (b) the software developer/programmer to understand exactly what is to be built.

---

## 1. Overview / Objective

A single web-based platform that combines:
1. **CRM** — manage client information and communication.
2. **Task Management** — create, assign, delegate, track and complete client work (tasks → sub-tasks).
3. **Document Management** — request documents from clients, receive them, attach work proofs, and let clients download completed deliverables.

The system must give the client **real-time visibility** of the status of their work.

---

## 2. User Roles & Logins (3 Portals)

| Role | Login | What they can do |
|------|-------|------------------|
| **Admin** (Partner/Firm owner) | Admin portal | Full control: manage employees, clients, task templates, assign/reassign any task, view all work, reports, settings |
| **Employee** (includes Team Leader / TL and junior staff) | Employee portal | View assigned work, create sub-tasks, delegate to juniors, request documents, upload completion proof, mark tasks complete |
| **Client** | Client portal | View real-time status of their tasks, upload requested documents, download completed documents, communicate with the firm |

### 2.1 Access Rules
- Every user logs in with **email + password** (optionally OTP on mobile/email).
- Role-based access: each role sees only its own dashboard and permitted data.
- An employee sees only tasks/clients assigned to them (Admin sees everything).
- A client sees **only their own** data.

---

## 3. Module-wise Functional Requirements

### Module A — Admin Panel
1. Dashboard (firm-wide view: total clients, tasks by status, employee workload, overdue items).
2. Employee management — add/edit/deactivate employees, define designation (TL / Junior).
3. Client management — add/edit/deactivate clients, client master data.
4. Task template management — maintain the **predefined task list** and corresponding **sub-task list** (see Module F).
5. Assign any client's task to any employee (TL/owner).
6. Reassign tasks (e.g., if an employee leaves).
7. Reports & analytics (see Module I).
8. System settings — firm profile, email templates, frequency settings, notification rules.

### Module B — Client Onboarding & Welcome Mail
1. Admin/employee adds a new client with details: name, business name, contact person, email, mobile, address, GSTIN/PAN, engagement type, etc.
2. On saving/onboarding:
   - A **client login** is auto-created.
   - A **welcome email** is sent automatically to the client containing: greeting, firm introduction, login credentials/secure link to set password, and what to expect next.
   - (Optional) Welcome SMS/WhatsApp.
3. Client can log in and complete their profile.

### Module C — Task Management (Core)
1. **Task structure (2 levels):**
   - **Task** — belongs to one client, e.g., "GST Filing — April 2026" or "Annual Audit FY 2025-26".
   - **Sub-task** — a task is divided into sub-tasks, e.g., "Collect sales data", "Reconcile GSTR-2A", "Prepare return", "File return".
2. **Assignment flow:**
   - Admin/employee assigns the **task** of a client to an employee — this person is the **TL (Team Leader) / Owner** of the task.
   - The TL creates/uses predefined **sub-tasks** and **delegates each sub-task to junior employees**.
3. **Fields on every task/sub-task:**
   - Title, description, client, task category
   - Assigned to (owner), delegated to (for sub-tasks)
   - Start date, due date, priority (High/Medium/Low)
   - **Frequency**: One-time / Weekly / Monthly / Quarterly / Yearly
   - Status: Not Started → In Progress → Pending from Client → Under Review → Completed
   - Remarks/comments thread, attachments
4. **Recurring tasks (frequency logic):**
   - When a task has frequency Weekly/Monthly/Quarterly/Yearly, a **new instance of the task (with its sub-tasks) is auto-created at each interval** after the previous period ends/completes.
   - Example: "GST Monthly Return" auto-appears every month with fresh due dates.
5. **Custom task creation:** Apart from predefined templates, admin/TL can create ad-hoc tasks and sub-tasks.

### Module D — Document Request & Document Management
1. **Requesting documents from client:**
   - The employee working on a task/sub-task marks the **respective client** and prepares a **list of required documents** (e.g., "Bank statement April", "Purchase register", "Previous ITR").
   - Client receives a **notification/email** about the document request.
   - Task status can show **"Pending from Client"**.
2. **Client uploads documents** against each requested item.
3. Employee is **notified** when the client uploads.
4. **Document repository:** All documents are stored client-wise and task-wise with version history, viewable/downloadable by permitted users.
5. **Client download:** Once a task is completed, the client can **download the final/completion documents** from their portal.

### Module E — Completion, Proof & Review Workflow
1. **Sub-task completion (by junior employee):**
   - Employee completes the work and marks the sub-task complete.
   - **Attaching proof of completion is MANDATORY** (file upload) — the system must not allow marking complete without an attachment.
2. **Task review & completion (by TL):**
   - A task can be marked complete **only when ALL its sub-tasks are completed**.
   - The TL **reviews** the sub-tasks and then marks the main task complete, **attaching all relevant completion documents** (final deliverables).
3. **Client visibility:** The client sees every status change in **real time** (e.g., In Progress → Pending from Client → Under Review → Completed) on their dashboard, without needing to call the firm.

### Module F — Predefined Task & Sub-task Templates
1. System comes with a **built-in master list** of standard CA-firm tasks with their standard sub-tasks, e.g.:
   - GST Registration / GSTR-1 / GSTR-3B / Annual Return
   - Income Tax Return Filing / Tax Audit / TDS Returns
   - Company Incorporation / ROC Annual Filing
   - Bookkeeping & Accounting / Payroll
   - Audit & Assurance
2. Admin can add/edit/deactivate templates and their sub-tasks.
3. When a task is created from a template, its sub-tasks are auto-generated.

### Module G — Notifications & Communication
1. Email (and optional SMS/WhatsApp/in-app) alerts for:
   - Welcome mail on client onboarding
   - Task assigned / sub-task delegated
   - Document requested from client
   - Client uploaded documents
   - Task/sub-task completed
   - Due date reminders / overdue escalation
2. Comment/remark thread on each task for internal and client communication.

### Module H — Dashboards
1. **Admin:** firm-wide task status, employee-wise workload, overdue list, client-wise summary.
2. **Employee:** my tasks, my sub-tasks, due today/this week, pending from clients.
3. **Client:** their tasks with live status, pending document requests, completed items with download links.

### Module I — Reports
1. Task status report (client-wise, employee-wise, period-wise).
2. Pending/overdue work report.
3. Employee productivity report (tasks completed vs assigned, TAT).
4. Client-wise document register.
5. Export to Excel/PDF.

### Module J — Audit Trail & Security
1. Every action (create/assign/delegate/upload/complete/delete) is logged with user, date & time.
2. Role-based access control; clients cannot see other clients' data.
3. Secure password storage, session timeout, data backup.
4. Document access restricted by role and assignment.

---

## 4. End-to-End Workflow (Simple Story)

1. Admin adds client → client gets **welcome mail + login**.
2. Admin/employee creates a **task** for the client (from template or custom, with frequency) and assigns it to a **TL**.
3. TL splits it into **sub-tasks** and **delegates** them to junior employees.
4. If documents are needed, the employee raises a **document request** to the client (list of documents).
5. Client uploads documents → status moves from **Pending from Client** to **In Progress**.
6. Junior completes each sub-task with **mandatory proof attachment**.
7. When all sub-tasks are done, **TL reviews** and completes the task, attaching final documents.
8. Client sees status **live** throughout, and **downloads** final documents after completion.
9. If the task is recurring, it **reappears automatically** in the next period.

---

## 5. Data to be Stored (Key Entities)

- **Users** (Admin / Employee / Client logins & roles)
- **Clients** (master data, credentials, contact details)
- **Employees** (designation: TL/Junior, reporting)
- **Task Templates** (predefined task + sub-task lists)
- **Tasks** (client, owner/TL, dates, priority, frequency, status)
- **Sub-tasks** (parent task, delegated-to, status, proof)
- **Document Requests** (client, task, list of items, status)
- **Documents/Attachments** (uploaded files, version, linked task/sub-task)
- **Notifications & Emails** (welcome mail, alerts, reminders)
- **Audit Logs** (who did what, when)

---

## 6. Non-Functional Requirements

1. **Web-based application** (responsive — usable on desktop & mobile browser).
2. **Performance:** fast dashboards; real-time (or near real-time) status updates for clients.
3. **Security:** HTTPS, encrypted passwords, role-based access, secure file storage.
4. **Reliability:** daily automated backups; data export option.
5. **Scalability:** should support growing number of clients, employees and documents.
6. **Usability:** simple UI — firm staff and clients should need minimal training.

---

## 7. Suggested Technology (Indicative — developer may finalize)

- **Frontend:** React (TypeScript) — this project's existing stack.
- **Backend:** Node.js (Express/NestJS) or similar REST API.
- **Database:** PostgreSQL / MySQL.
- **File storage:** Server storage or cloud (AWS S3 / equivalent).
- **Email:** SMTP / transactional email service (for welcome mail & alerts).
- **Authentication:** JWT-based login with role management.
- **Real-time updates:** WebSockets/polling for live status on client portal.

---

## 8. Deliverables Expected from Developer

1. Working application with the 3 portals (Admin, Employee, Client).
2. Predefined task/sub-task master data loaded.
3. Welcome-email and notification system configured.
4. User manual + admin guide; basic training session for staff.
5. Source code handover with documentation.
6. (Optional) Deployment on firm's server/cloud + AMC/support terms.

---

## 9. Future Scope (Phase 2 — Optional)

- Client billing/fee tracking & payment reminders.
- WhatsApp/SMS integration.
- Mobile app (Android/iOS).
- Digital signature on documents.
- Integration with accounting software (Tally/Zoho) and government portals.
- Client feedback/rating after task completion.

---

*Prepared as a requirement outline for discussion with the software developer. Items marked "Optional" can be decided based on budget and timeline.*
