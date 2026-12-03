import bcrypt from "bcryptjs"
import fs from "node:fs"
import path from "node:path"

function isoOffsetDays(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function isoDateTimeOffsetHours(hours) {
  const d = new Date(Date.now() + hours * 3600 * 1000)
  return d.toISOString().replace("T", " ").slice(0, 19)
}

function createSampleFile(uploadsDir, storedName, originalName, summary) {
  const filePath = path.join(uploadsDir, storedName)
  const content = [
    `CAWork Practice OS — Sample Document`,
    `File: ${originalName}`,
    `Generated: ${new Date().toISOString()}`,
    `--------------------------------------------------`,
    summary,
  ].join("\n")
  fs.writeFileSync(filePath, content, "utf8")
  return Buffer.byteLength(content, "utf8")
}

export const DEMO_TEMPLATES = [
  {
    name: "GSTR-1 Filing",
    category: "GST",
    default_frequency: "monthly",
    description: "Monthly outward supplies return reconciliation and portal filing",
    subtasks: [
      "Collect sales data and invoices from client",
      "Reconcile sales data with books",
      "Prepare GSTR-1",
      "File GSTR-1 and share acknowledgment",
    ],
  },
  {
    name: "GSTR-3B Filing",
    category: "GST",
    default_frequency: "monthly",
    description: "Monthly summary return with GSTR-2B ITC matching and tax challan",
    subtasks: [
      "Collect purchase and sales data",
      "Reconcile ITC with GSTR-2B",
      "Compute tax liability and prepare challan",
      "File GSTR-3B and share acknowledgment",
    ],
  },
  {
    name: "Income Tax Return Filing",
    category: "Income Tax",
    default_frequency: "yearly",
    description: "Annual ITR computation, AIS/26AS reconciliation and e-verification",
    subtasks: [
      "Collect documents (bank statements, Form 16, investment proofs)",
      "Compute total income and tax liability",
      "Prepare draft return for client approval",
      "File ITR and share acknowledgment",
      "Ensure e-verification by client",
    ],
  },
  {
    name: "TDS Return Filing",
    category: "TDS",
    default_frequency: "quarterly",
    description: "Quarterly TDS return (24Q/26Q) validation and Form 16/16A release",
    subtasks: [
      "Collect TDS deduction data and challans",
      "Verify PAN details of deductees",
      "Prepare and validate TDS return",
      "File return and generate Form 16/16A",
    ],
  },
  {
    name: "GST Registration",
    category: "GST",
    default_frequency: "one-time",
    description: "New GST registration or additional place of business filing",
    subtasks: [
      "Collect KYC and business documents",
      "Prepare registration application",
      "File application on GST portal",
      "Follow up with department on queries",
      "Obtain GSTIN certificate and share with client",
    ],
  },
  {
    name: "Bookkeeping & Accounting",
    category: "Accounting",
    default_frequency: "monthly",
    description: "Monthly books writing, bank reconciliation, and MIS reporting",
    subtasks: [
      "Collect vouchers, bills and bank statements",
      "Record transactions in books",
      "Bank reconciliation",
      "Finalize trial balance and share MIS",
    ],
  },
  {
    name: "ROC Annual Filing",
    category: "Company Law",
    default_frequency: "yearly",
    description: "Annual AOC-4 and MGT-7/7A statutory MCA compliance",
    subtasks: [
      "Collect financial statements and AGM details",
      "Prepare and file AOC-4",
      "Prepare and file MGT-7",
      "Share filing receipts with client",
    ],
  },
  {
    name: "Tax Audit",
    category: "Audit",
    default_frequency: "yearly",
    description: "Statutory Tax Audit under section 44AB (Form 3CA/3CB & 3CD)",
    subtasks: [
      "Collect books of account and trial balance",
      "Verify Form 3CD clauses",
      "Prepare Form 3CA/3CB and 3CD",
      "Client approval of audit report",
      "Upload audit report on income tax portal",
    ],
  },
]

export function seedCoreUsersAndTemplates(db) {
  const userCount = db.prepare("SELECT COUNT(*) AS c FROM users").get().c
  if (userCount === 0) {
    const adminHash = bcrypt.hashSync("admin123", 10)
    db.prepare(
      "INSERT INTO users (email, password_hash, name, role, designation, phone) VALUES (?, ?, ?, 'admin', NULL, ?)"
    ).run("admin@cafirm.com", adminHash, "Firm Partner", "9820010000")

    const empHash = bcrypt.hashSync("employee123", 10)
    db.prepare(
      "INSERT INTO users (email, password_hash, name, role, designation, phone) VALUES (?, ?, ?, 'employee', 'TL', ?)"
    ).run("tl@cafirm.com", empHash, "Priya Sharma", "9820010001")
    db.prepare(
      "INSERT INTO users (email, password_hash, name, role, designation, phone) VALUES (?, ?, ?, 'employee', 'Junior', ?)"
    ).run("junior@cafirm.com", empHash, "Rahul Mehta", "9820010002")
    db.prepare(
      "INSERT INTO users (email, password_hash, name, role, designation, phone) VALUES (?, ?, ?, 'employee', 'Junior', ?)"
    ).run("sneha@cafirm.com", empHash, "Sneha Patel", "9820010003")
    db.prepare(
      "INSERT INTO users (email, password_hash, name, role, designation, phone) VALUES (?, ?, ?, 'employee', 'TL', ?)"
    ).run("amit@cafirm.com", empHash, "Amit Verma", "9820010004")
  }

  const tmplCount = db.prepare("SELECT COUNT(*) AS c FROM task_templates").get().c
  if (tmplCount === 0) {
    const insertTmpl = db.prepare(
      "INSERT INTO task_templates (name, category, description, default_frequency) VALUES (?, ?, ?, ?)"
    )
    const insertSub = db.prepare(
      "INSERT INTO subtask_templates (template_id, title, sort_order) VALUES (?, ?, ?)"
    )
    const tx = db.transaction(() => {
      for (const t of DEMO_TEMPLATES) {
        const info = insertTmpl.run(t.name, t.category, t.description, t.default_frequency)
        t.subtasks.forEach((s, i) => insertSub.run(info.lastInsertRowid, s, i + 1))
      }
    })
    tx()
  }
}

export function seedPracticeDemoData(db, uploadsDir, { forceReset = false } = {}) {
  if (forceReset) {
    db.transaction(() => {
      db.exec(`
        DELETE FROM task_notes;
        DELETE FROM audit_logs;
        DELETE FROM notifications;
        DELETE FROM document_requests;
        DELETE FROM subtasks;
        DELETE FROM documents;
        DELETE FROM tasks;
        DELETE FROM users;
        DELETE FROM clients;
        DELETE FROM subtask_templates;
        DELETE FROM task_templates;
      `)
    })()
    if (fs.existsSync(uploadsDir)) {
      for (const f of fs.readdirSync(uploadsDir)) {
        try {
          fs.unlinkSync(path.join(uploadsDir, f))
        } catch {
          // ignore
        }
      }
    }
  }

  seedCoreUsersAndTemplates(db)

  const clientCount = db.prepare("SELECT COUNT(*) AS c FROM clients").get().c
  if (clientCount > 0) return

  const admin = db.prepare("SELECT id FROM users WHERE email = 'admin@cafirm.com'").get()
  const priya = db.prepare("SELECT id FROM users WHERE email = 'tl@cafirm.com'").get()
  const rahul = db.prepare("SELECT id FROM users WHERE email = 'junior@cafirm.com'").get()
  let sneha = db.prepare("SELECT id FROM users WHERE email = 'sneha@cafirm.com'").get()
  let amit = db.prepare("SELECT id FROM users WHERE email = 'amit@cafirm.com'").get()
  const empHash = bcrypt.hashSync("employee123", 10)
  if (!sneha) {
    const info = db
      .prepare("INSERT INTO users (email, password_hash, name, role, designation, phone) VALUES (?, ?, ?, 'employee', 'Junior', ?)")
      .run("sneha@cafirm.com", empHash, "Sneha Patel", "9820010003")
    sneha = { id: info.lastInsertRowid }
  }
  if (!amit) {
    const info = db
      .prepare("INSERT INTO users (email, password_hash, name, role, designation, phone) VALUES (?, ?, ?, 'employee', 'TL', ?)")
      .run("amit@cafirm.com", empHash, "Amit Verma", "9820010004")
    amit = { id: info.lastInsertRowid }
  }

  const clientHash = bcrypt.hashSync("client123", 10)
  const demoClients = [
    {
      name: "Sharma Enterprises",
      business_name: "Sharma Retail & Trading Pvt Ltd",
      contact_person: "Rohit Sharma",
      email: "rohit@sharmaenterprises.in",
      phone: "9821122334",
      address: "402, Trade Centre, Bandra Kurla Complex, Mumbai 400051",
      pan: "AABCS1234F",
      gstin: "27AABCS1234F1Z5",
      engagement_type: "GST Compliance",
    },
    {
      name: "Mehta Industries LLP",
      business_name: "Mehta Precision Components LLP",
      contact_person: "Kunal Mehta",
      email: "kunal@mehtaindustries.in",
      phone: "9825098765",
      address: "Plot 18, GIDC Phase II, Vatva, Ahmedabad 382445",
      pan: "AADFM5678K",
      gstin: "24AADFM5678K1Z2",
      engagement_type: "Income Tax",
    },
    {
      name: "GreenLeaf Ventures",
      business_name: "GreenLeaf Agro Exports Pvt Ltd",
      contact_person: "Ananya Rao",
      email: "ananya@greenleaf.in",
      phone: "9845011223",
      address: "12 MG Road, Indiranagar, Bengaluru 560038",
      pan: "AAECG9012M",
      gstin: "29AAECG9012M1Z8",
      engagement_type: "Audit",
    },
    {
      name: "Apex Solutions",
      business_name: "Apex Digital Consulting",
      contact_person: "Vikram Joshi",
      email: "vikram@apexsolutions.co.in",
      phone: "9820455667",
      address: "705, Cyber Hub Tower B, Pune 411014",
      pan: "AAHFA3456P",
      gstin: "27AAHFA3456P1Z1",
      engagement_type: "Bookkeeping",
    },
    {
      name: "Patel Trading Co.",
      business_name: "Patel Agro & Commodities",
      contact_person: "Nilesh Patel",
      email: "nilesh@pateltrading.in",
      phone: "9898112233",
      address: "24 Market Yard, Rajkot 360003",
      pan: "AABFP7890R",
      gstin: "24AABFP7890R1Z4",
      engagement_type: "GST Compliance",
    },
    {
      name: "BlueSky Technologies",
      business_name: "BlueSky Cloud Systems Pvt Ltd",
      contact_person: "Meera Nair",
      email: "meera@blueskytech.io",
      phone: "9811044556",
      address: "Tower C, DLF Cyber City, Gurugram 122002",
      pan: "AAACB4321D",
      gstin: "07AAACB4321D1Z9",
      engagement_type: "Company Law / ROC",
    },
  ]

  const clientIds = {}
  const clientUserIds = {}

  const insertClient = db.prepare(
    `INSERT INTO clients (name, business_name, contact_person, email, phone, address, pan, gstin, engagement_type)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
  const insertClientUser = db.prepare(
    `INSERT INTO users (email, password_hash, name, role, phone, client_id) VALUES (?, ?, ?, 'client', ?, ?)`
  )

  for (const c of demoClients) {
    const res = insertClient.run(
      c.name,
      c.business_name,
      c.contact_person,
      c.email,
      c.phone,
      c.address,
      c.pan,
      c.gstin,
      c.engagement_type
    )
    const cid = res.lastInsertRowid
    clientIds[c.name] = cid
    const uRes = insertClientUser.run(c.email, clientHash, c.contact_person, c.phone, cid)
    clientUserIds[c.name] = uRes.lastInsertRowid
  }

  const tmpls = db.prepare("SELECT id, name FROM task_templates").all()
  const tmplByName = Object.fromEntries(tmpls.map((t) => [t.name, t.id]))

  const insertTask = db.prepare(
    `INSERT INTO tasks (client_id, title, description, category, owner_id, priority, frequency, start_date, due_date, status, template_id, review_notes, created_by, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
  const insertSub = db.prepare(
    `INSERT INTO subtasks (task_id, title, assignee_id, status, due_date, proof_document_id, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
  const insertDoc = db.prepare(
    `INSERT INTO documents (client_id, task_id, subtask_id, request_id, uploaded_by, original_name, stored_name, mime_type, size, kind)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
  const insertReq = db.prepare(
    `INSERT INTO document_requests (task_id, subtask_id, client_id, requested_by, item_name, status)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
  const insertNote = db.prepare(
    `INSERT INTO task_notes (task_id, user_id, body, is_internal, created_at) VALUES (?, ?, ?, ?, ?)`
  )
  const insertNotif = db.prepare(
    `INSERT INTO notifications (user_id, message, link, read, created_at) VALUES (?, ?, ?, ?, ?)`
  )
  const insertAudit = db.prepare(
    `INSERT INTO audit_logs (user_id, action, entity, entity_id, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)`
  )

  const addDocFile = ({ clientId, taskId, subtaskId = null, requestId = null, uploadedBy, originalName, kind, summary }) => {
    const storedName = `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${originalName.replace(/[^a-zA-Z0-9._-]/g, "_")}`
    const size = createSampleFile(uploadsDir, storedName, originalName, summary)
    const info = insertDoc.run(
      clientId,
      taskId,
      subtaskId,
      requestId,
      uploadedBy,
      originalName,
      storedName,
      "text/plain",
      size,
      kind
    )
    return info.lastInsertRowid
  }

  // 1. UNDER REVIEW — Ready for TL to review & attach final deliverables (Sharma Enterprises)
  const t1 = insertTask.run(
    clientIds["Sharma Enterprises"],
    "GSTR-3B Monthly Return — Nov 2026",
    "Monthly summary GST return with GSTR-2B ITC matching and PMT-06 challan preparation.",
    "GST",
    priya.id,
    "high",
    "monthly",
    isoOffsetDays(-12),
    isoOffsetDays(3),
    "under_review",
    tmplByName["GSTR-3B Filing"] || null,
    null,
    admin.id,
    null
  ).lastInsertRowid

  const t1Subs = [
    { title: "Collect purchase and sales data", assignee: rahul.id },
    { title: "Reconcile ITC with GSTR-2B", assignee: rahul.id },
    { title: "Compute tax liability and prepare challan", assignee: sneha.id },
    { title: "Prepare draft GSTR-3B return for TL verification", assignee: rahul.id },
  ]
  t1Subs.forEach((s, idx) => {
    const subId = insertSub.run(
      t1,
      s.title,
      s.assignee,
      "completed",
      isoOffsetDays(1 + idx),
      null,
      isoDateTimeOffsetHours(-24 + idx * 4)
    ).lastInsertRowid
    const proofId = addDocFile({
      clientId: clientIds["Sharma Enterprises"],
      taskId: t1,
      subtaskId: subId,
      uploadedBy: s.assignee,
      originalName: `GSTR3B_Workpaper_Step${idx + 1}.txt`,
      kind: "proof",
      summary: `Completion proof for sub-task "${s.title}" on Sharma Enterprises GSTR-3B Nov 2026.`,
    })
    db.prepare("UPDATE subtasks SET proof_document_id = ? WHERE id = ?").run(proofId, subId)
  })
  const t1ReqId = insertReq.run(
    t1,
    null,
    clientIds["Sharma Enterprises"],
    rahul.id,
    "Purchase & Sales Register — Nov 2026",
    "uploaded"
  ).lastInsertRowid
  addDocFile({
    clientId: clientIds["Sharma Enterprises"],
    taskId: t1,
    requestId: t1ReqId,
    uploadedBy: clientUserIds["Sharma Enterprises"],
    originalName: "Sharma_Purchase_Sales_Nov2026.txt",
    kind: "client_upload",
    summary: "Client-submitted sales and purchase summary register for Nov 2026.",
  })

  // 2. PENDING FROM CLIENT — TDS Return (Mehta Industries LLP)
  const t2 = insertTask.run(
    clientIds["Mehta Industries LLP"],
    "TDS Return Q3 (Form 24Q / 26Q)",
    "Quarterly TDS deduction verification, PAN validation and challan matching.",
    "TDS",
    priya.id,
    "high",
    "quarterly",
    isoOffsetDays(-10),
    isoOffsetDays(5),
    "pending_from_client",
    tmplByName["TDS Return Filing"] || null,
    null,
    admin.id,
    null
  ).lastInsertRowid
  const t2Sub1 = insertSub.run(t2, "Verify PAN details of deductees", rahul.id, "completed", isoOffsetDays(-2), null, isoDateTimeOffsetHours(-30)).lastInsertRowid
  const t2Proof1 = addDocFile({
    clientId: clientIds["Mehta Industries LLP"],
    taskId: t2,
    subtaskId: t2Sub1,
    uploadedBy: rahul.id,
    originalName: "PAN_Verification_Log_Q3.txt",
    kind: "proof",
    summary: "All 42 vendor PAN records verified cleanly against TRACES.",
  })
  db.prepare("UPDATE subtasks SET proof_document_id = ? WHERE id = ?").run(t2Proof1, t2Sub1)
  const t2Sub2 = insertSub.run(t2, "Collect TDS deduction data and challans", sneha.id, "pending_from_client", isoOffsetDays(2), null, null).lastInsertRowid
  insertSub.run(t2, "Prepare and validate TDS return", rahul.id, "not_started", isoOffsetDays(4), null, null)
  insertSub.run(t2, "File return and generate Form 16/16A", priya.id, "not_started", isoOffsetDays(5), null, null)
  insertReq.run(t2, t2Sub2, clientIds["Mehta Industries LLP"], sneha.id, "Deduction register for Q3 (Oct–Dec)", "pending")
  insertReq.run(t2, t2Sub2, clientIds["Mehta Industries LLP"], sneha.id, "Challan 281 payment receipts", "pending")

  // 3. IN PROGRESS + Pending Client Doc — GSTR-1 (Sharma Enterprises)
  const t3 = insertTask.run(
    clientIds["Sharma Enterprises"],
    "GSTR-1 Outward Supplies — Nov 2026",
    "Monthly B2B/B2C invoice reconciliation and HSN summary filing.",
    "GST",
    priya.id,
    "high",
    "monthly",
    isoOffsetDays(-8),
    isoOffsetDays(2),
    "in_progress",
    tmplByName["GSTR-1 Filing"] || null,
    null,
    admin.id,
    null
  ).lastInsertRowid
  const t3Sub1 = insertSub.run(t3, "Collect sales data and invoices from client", rahul.id, "completed", isoOffsetDays(-1), null, isoDateTimeOffsetHours(-12)).lastInsertRowid
  const t3Proof1 = addDocFile({
    clientId: clientIds["Sharma Enterprises"],
    taskId: t3,
    subtaskId: t3Sub1,
    uploadedBy: rahul.id,
    originalName: "Sales_Register_Verified_Nov2026.txt",
    kind: "proof",
    summary: "Verified 184 B2B invoices and 3 credit notes against books.",
  })
  db.prepare("UPDATE subtasks SET proof_document_id = ? WHERE id = ?").run(t3Proof1, t3Sub1)
  insertSub.run(t3, "Reconcile sales data with books", rahul.id, "in_progress", isoOffsetDays(1), null, null)
  insertSub.run(t3, "Prepare GSTR-1 JSON", sneha.id, "not_started", isoOffsetDays(2), null, null)
  insertSub.run(t3, "File GSTR-1 and share acknowledgment", priya.id, "not_started", isoOffsetDays(2), null, null)
  const t3Req1 = insertReq.run(t3, null, clientIds["Sharma Enterprises"], rahul.id, "Export Invoice Copies (Nov 2026)", "uploaded").lastInsertRowid
  addDocFile({
    clientId: clientIds["Sharma Enterprises"],
    taskId: t3,
    requestId: t3Req1,
    uploadedBy: clientUserIds["Sharma Enterprises"],
    originalName: "Export_Invoices_Nov2026.txt",
    kind: "client_upload",
    summary: "Signed export shipping bills and invoices for November 2026.",
  })
  insertReq.run(t3, null, clientIds["Sharma Enterprises"], rahul.id, "Credit & Debit Notes Summary — Nov 2026", "pending")

  // 4. COMPLETED WITH DELIVERABLES — Bookkeeping & MIS (Sharma Enterprises)
  const t4 = insertTask.run(
    clientIds["Sharma Enterprises"],
    "Bookkeeping & MIS — Oct 2026",
    "Monthly books closing, bank reconciliation, and management P&L summary.",
    "Accounting",
    priya.id,
    "medium",
    "monthly",
    isoOffsetDays(-35),
    isoOffsetDays(-5),
    "completed",
    tmplByName["Bookkeeping & Accounting"] || null,
    "All bank accounts reconciled with zero suspense balance. Final MIS released to client.",
    admin.id,
    isoDateTimeOffsetHours(-48)
  ).lastInsertRowid
  for (const sTitle of [
    "Collect vouchers, bills and bank statements",
    "Record transactions in books",
    "Bank reconciliation",
    "Finalize trial balance and share MIS",
  ]) {
    const sid = insertSub.run(t4, sTitle, sneha.id, "completed", isoOffsetDays(-6), null, isoDateTimeOffsetHours(-52)).lastInsertRowid
    const pid = addDocFile({
      clientId: clientIds["Sharma Enterprises"],
      taskId: t4,
      subtaskId: sid,
      uploadedBy: sneha.id,
      originalName: `MIS_Proof_${sid}.txt`,
      kind: "proof",
      summary: `Supporting ledger extract for "${sTitle}".`,
    })
    db.prepare("UPDATE subtasks SET proof_document_id = ? WHERE id = ?").run(pid, sid)
  }
  addDocFile({
    clientId: clientIds["Sharma Enterprises"],
    taskId: t4,
    uploadedBy: priya.id,
    originalName: "Sharma_MIS_TrialBalance_Oct2026_Final.txt",
    kind: "final",
    summary: "Reviewed Final MIS Report, P&L Statement, and Bank Reconciliation for October 2026.",
  })

  // 5. NOT STARTED — Weekly Cash & Bank Reconciliation (Apex Solutions)
  const t5 = insertTask.run(
    clientIds["Apex Solutions"],
    "Weekly Bank & Payment Gateway Reconciliation",
    "Weekly Razorpay/Stripe settlement and bank book matching.",
    "Accounting",
    amit.id,
    "medium",
    "weekly",
    isoOffsetDays(0),
    isoOffsetDays(4),
    "not_started",
    tmplByName["Bookkeeping & Accounting"] || null,
    null,
    admin.id,
    null
  ).lastInsertRowid
  insertSub.run(t5, "Download weekly bank & gateway statements", rahul.id, "not_started", isoOffsetDays(2), null, null)
  insertSub.run(t5, "Match settlements against invoices", sneha.id, "not_started", isoOffsetDays(3), null, null)
  insertSub.run(t5, "Publish weekly cashflow summary", amit.id, "not_started", isoOffsetDays(4), null, null)

  // 6. OVERDUE + IN PROGRESS — Tax Audit u/s 44AB (GreenLeaf Ventures)
  const t6 = insertTask.run(
    clientIds["GreenLeaf Ventures"],
    "Tax Audit u/s 44AB (FY 2025-26)",
    "Form 3CA/3CB and 3CD clause-by-clause audit verification.",
    "Audit",
    priya.id,
    "high",
    "yearly",
    isoOffsetDays(-28),
    isoOffsetDays(-2),
    "in_progress",
    tmplByName["Tax Audit"] || null,
    null,
    admin.id,
    null
  ).lastInsertRowid
  const t6s1 = insertSub.run(t6, "Collect books of account and trial balance", rahul.id, "completed", isoOffsetDays(-10), null, isoDateTimeOffsetHours(-72)).lastInsertRowid
  const t6p1 = addDocFile({
    clientId: clientIds["GreenLeaf Ventures"],
    taskId: t6,
    subtaskId: t6s1,
    uploadedBy: rahul.id,
    originalName: "GreenLeaf_TrialBalance_Signoff.txt",
    kind: "proof",
    summary: "Audited trial balance and fixed asset schedule confirmed.",
  })
  db.prepare("UPDATE subtasks SET proof_document_id = ? WHERE id = ?").run(t6p1, t6s1)
  insertSub.run(t6, "Verify Form 3CD clauses", rahul.id, "in_progress", isoOffsetDays(-3), null, null)
  insertSub.run(t6, "Prepare Form 3CA/3CB and 3CD", priya.id, "not_started", isoOffsetDays(-2), null, null)

  // 7. PENDING FROM CLIENT — GST Registration Branch Addition (Patel Trading Co.)
  const t7 = insertTask.run(
    clientIds["Patel Trading Co."],
    "GST Registration — Additional Godown Branch",
    "Core amendment on GST portal for new Rajkot warehouse.",
    "GST",
    amit.id,
    "medium",
    "one-time",
    isoOffsetDays(-4),
    isoOffsetDays(8),
    "pending_from_client",
    tmplByName["GST Registration"] || null,
    null,
    admin.id,
    null
  ).lastInsertRowid
  const t7s1 = insertSub.run(t7, "Collect KYC and godown address documents", sneha.id, "pending_from_client", isoOffsetDays(3), null, null).lastInsertRowid
  insertSub.run(t7, "File REG-14 amendment on GST portal", amit.id, "not_started", isoOffsetDays(6), null, null)
  insertReq.run(t7, t7s1, clientIds["Patel Trading Co."], sneha.id, "Warehouse Rent Agreement & Owner NOC", "pending")
  insertReq.run(t7, t7s1, clientIds["Patel Trading Co."], sneha.id, "Latest Electricity Bill of Godown", "pending")

  // 8. COMPLETED — ROC Annual Filing (BlueSky Technologies)
  const t8 = insertTask.run(
    clientIds["BlueSky Technologies"],
    "ROC Annual Filing (AOC-4 & MGT-7)",
    "Annual MCA financial statements and annual return filing.",
    "Company Law",
    priya.id,
    "low",
    "yearly",
    isoOffsetDays(-40),
    isoOffsetDays(-8),
    "completed",
    tmplByName["ROC Annual Filing"] || null,
    "AOC-4 and MGT-7 filed cleanly. SRN receipts uploaded for client record.",
    admin.id,
    isoDateTimeOffsetHours(-96)
  ).lastInsertRowid
  const t8s1 = insertSub.run(t8, "Prepare and file AOC-4 & MGT-7", amit.id, "completed", isoOffsetDays(-9), null, isoDateTimeOffsetHours(-100)).lastInsertRowid
  const t8p1 = addDocFile({
    clientId: clientIds["BlueSky Technologies"],
    taskId: t8,
    subtaskId: t8s1,
    uploadedBy: amit.id,
    originalName: "MCA_Challan_Workpaper.txt",
    kind: "proof",
    summary: "AOC-4 and MGT-7 challans verified.",
  })
  db.prepare("UPDATE subtasks SET proof_document_id = ? WHERE id = ?").run(t8p1, t8s1)
  addDocFile({
    clientId: clientIds["BlueSky Technologies"],
    taskId: t8,
    uploadedBy: priya.id,
    originalName: "BlueSky_AOC4_MGT7_SRN_Receipts.txt",
    kind: "final",
    summary: "Official MCA SRN Filing Receipts for FY 2025-26.",
  })

  // 9. UNDER REVIEW — ITR-6 Filing (GreenLeaf Ventures)
  const t9 = insertTask.run(
    clientIds["GreenLeaf Ventures"],
    "Income Tax Return (ITR-6) — AY 2026-27",
    "Corporate income tax computation, MAT check, and ITR-6 XML validation.",
    "Income Tax",
    amit.id,
    "high",
    "yearly",
    isoOffsetDays(-15),
    isoOffsetDays(6),
    "under_review",
    tmplByName["Income Tax Return Filing"] || null,
    null,
    admin.id,
    null
  ).lastInsertRowid
  const t9s1 = insertSub.run(t9, "Compute total income, MAT & tax liability", rahul.id, "completed", isoOffsetDays(2), null, isoDateTimeOffsetHours(-6)).lastInsertRowid
  const t9p1 = addDocFile({
    clientId: clientIds["GreenLeaf Ventures"],
    taskId: t9,
    subtaskId: t9s1,
    uploadedBy: rahul.id,
    originalName: "ITR6_Tax_Computation_AY2627.txt",
    kind: "proof",
    summary: "Complete ITR-6 computation & 26AS/AIS reconciliation statement.",
  })
  db.prepare("UPDATE subtasks SET proof_document_id = ? WHERE id = ?").run(t9p1, t9s1)

  // Notes (Internal & Client-visible)
  insertNote.run(
    t1,
    rahul.id,
    "GSTR-2B matched 100% with purchase register; ₹14,200 ineligible ITC reversed as per Rule 42.",
    1,
    isoDateTimeOffsetHours(-10)
  )
  insertNote.run(
    t1,
    priya.id,
    "Draft figures verified. Ready for final filing and release.",
    1,
    isoDateTimeOffsetHours(-4)
  )
  insertNote.run(
    t3,
    priya.id,
    "Hi Rohit, we have received the export invoices. Please upload the Nov credit notes summary so we can finalize GSTR-1.",
    0,
    isoDateTimeOffsetHours(-5)
  )
  insertNote.run(
    t3,
    clientUserIds["Sharma Enterprises"],
    "Thanks Priya! Our accounts team is exporting the credit notes PDF today.",
    0,
    isoDateTimeOffsetHours(-2)
  )

  // Notifications
  insertNotif.run(priya.id, `Sub-task completed with proof — review "GSTR-3B Monthly Return — Nov 2026"`, `/tasks/${t1}`, 0, isoDateTimeOffsetHours(-4))
  insertNotif.run(rahul.id, `Sub-task "Reconcile sales data with books" assigned under Sharma Enterprises`, `/tasks/${t3}`, 0, isoDateTimeOffsetHours(-8))
  insertNotif.run(clientUserIds["Sharma Enterprises"], `Documents requested for "GSTR-1 Outward Supplies — Nov 2026"`, `/requests`, 0, isoDateTimeOffsetHours(-5))
  insertNotif.run(clientUserIds["Sharma Enterprises"], `Your task "Bookkeeping & MIS — Oct 2026" is completed. Deliverables ready for download.`, `/tasks/${t4}`, 1, isoDateTimeOffsetHours(-48))

  // Audit logs
  insertAudit.run(admin.id, "create", "client", clientIds["Sharma Enterprises"], "Sharma Enterprises", isoDateTimeOffsetHours(-72))
  insertAudit.run(admin.id, "create", "task", t1, "GSTR-3B Monthly Return — Nov 2026", isoDateTimeOffsetHours(-48))
  insertAudit.run(clientUserIds["Sharma Enterprises"], "upload", "document", t1ReqId, "Purchase & Sales Register — Nov 2026", isoDateTimeOffsetHours(-30))
  insertAudit.run(rahul.id, "complete", "subtask", t1Subs.length, "Prepare draft GSTR-3B return for TL verification", isoDateTimeOffsetHours(-4))
  insertAudit.run(priya.id, "complete", "task", t4, "Bookkeeping & MIS — Oct 2026", isoDateTimeOffsetHours(-48))
  insertAudit.run(priya.id, "complete", "task", t8, "ROC Annual Filing (AOC-4 & MGT-7)", isoDateTimeOffsetHours(-96))
}
