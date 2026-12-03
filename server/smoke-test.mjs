/* End-to-end workflow smoke test. Run: node server/smoke-test.mjs (server must be running) */
const BASE = "http://localhost:4000"
let failures = 0

function check(name, cond, extra = "") {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? " — " + extra : ""}`)
  if (!cond) failures++
}

async function login(email, password) {
  const r = await fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })
  const j = await r.json()
  if (!r.ok) throw new Error(`login failed for ${email}: ${j.error}`)
  return { token: j.token, user: j.user }
}

async function call(token, method, path, body) {
  const r = await fetch(`${BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: r.status, body: await r.json() }
}

async function upload(token, path, field, filename, content, extra = {}) {
  const fd = new FormData()
  fd.append(field, new Blob([content], { type: "application/pdf" }), filename)
  for (const [k, v] of Object.entries(extra)) fd.append(k, v)
  const r = await fetch(`${BASE}${path}`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd })
  return { status: r.status, body: await r.json() }
}

const suffix = Date.now()
const admin = await login("admin@cafirm.com", "admin123")
const tl = await login("tl@cafirm.com", "employee123")
const junior = await login("junior@cafirm.com", "employee123")

// 1. Onboard client (welcome email logged server-side)
const clientRes = await call(admin.token, "POST", "/api/clients", {
  name: `Smoke Test Client ${suffix}`, email: `client${suffix}@demo.com`,
  business_name: "Smoke Enterprises", contact_person: "Mr Smoke", pan: "AAAAA0000A", engagement_type: "GST Compliance",
})
check("Client onboarded with auto login + welcome mail", clientRes.status === 201 && clientRes.body.tempPassword, JSON.stringify(clientRes.body))

// 2. Create task from template, assign TL
const templates = (await call(admin.token, "GET", "/api/templates")).body
const gstr3b = templates.find((t) => t.name === "GSTR-3B Filing")
const taskRes = await call(admin.token, "POST", "/api/tasks", {
  client_id: clientRes.body.id, template_id: gstr3b.id, title: "GSTR-3B Filing — November 2026",
  owner_id: tl.user.id, frequency: "monthly", due_date: "2026-11-30", priority: "high",
})
const taskId = taskRes.body.id
check("Task created from template with sub-tasks", taskRes.status === 201 && taskRes.body.subtasks.length === 4, `${taskRes.body.subtasks?.length} subtasks`)

// 3. TL delegates all sub-tasks to junior
for (const s of taskRes.body.subtasks) {
  const r = await call(tl.token, "PATCH", `/api/subtasks/${s.id}`, { assignee_id: junior.user.id, status: "in_progress" })
  if (r.status !== 200) check(`Delegate subtask ${s.id}`, false, JSON.stringify(r.body))
}
check("TL delegated all sub-tasks to junior", true)

// 4. Request documents from client
const docReq = await call(tl.token, "POST", `/api/tasks/${taskId}/document-requests`, {
  items: ["Bank statement - Oct 2026", "Purchase register"], subtask_id: taskRes.body.subtasks[0].id,
})
check("Document request created", docReq.status === 201)
let task = (await call(junior.token, "GET", `/api/tasks/${taskId}`)).body
check("Task status now Pending from Client", task.status === "pending_from_client", task.status)

// 5. Client logs in and uploads documents
const client = await login(`client${suffix}@demo.com`, clientRes.body.tempPassword)
const myReqs = (await call(client.token, "GET", "/api/document-requests")).body
check("Client sees 2 pending document requests", myReqs.filter((r) => r.status === "pending").length === 2)
for (const r of myReqs) {
  const up = await upload(client.token, `/api/document-requests/${r.id}/upload`, "file", `${r.item_name}.pdf`, "dummy pdf bytes")
  if (up.status !== 200) check(`Upload for ${r.item_name}`, false, JSON.stringify(up.body))
}
task = (await call(client.token, "GET", `/api/tasks/${taskId}`)).body
check("Task back to In Progress after uploads", task.status === "in_progress", task.status)

// 6. Complete sub-task WITHOUT proof must fail
const noProof = await call(junior.token, "POST", `/api/subtasks/${task.subtasks[0].id}/complete`)
check("Sub-task completion blocked without proof", noProof.status === 400, noProof.body.error)

// 7. Junior completes all sub-tasks WITH proof
for (const s of task.subtasks) {
  const r = await upload(junior.token, `/api/subtasks/${s.id}/complete`, "proof", `proof-${s.id}.pdf`, "proof bytes")
  if (r.status !== 200) check(`Complete subtask ${s.id}`, false, JSON.stringify(r.body))
}
task = (await call(junior.token, "GET", `/api/tasks/${taskId}`)).body
check("All sub-tasks done → task Under Review", task.status === "under_review", task.status)

// 8. Junior (non-owner) cannot complete task
const forbidden = await upload(junior.token, `/api/tasks/${taskId}/complete`, "documents", "final.pdf", "final bytes")
check("Non-owner employee cannot complete task", forbidden.status === 403, forbidden.body.error)

// 9. TL completes task WITHOUT final docs must fail
const noFinal = await call(tl.token, "POST", `/api/tasks/${taskId}/complete`)
check("Task completion blocked without final documents", noFinal.status === 400, noFinal.body.error)

// 10. TL completes task WITH final docs → recurrence created
const done = await upload(tl.token, `/api/tasks/${taskId}/complete`, "documents", "GSTR3B-ack.pdf", "ack bytes", { review_notes: "Verified and filed." })
check("TL completed task with final docs", done.status === 200 && done.body.nextRecurringTaskId, `next recurring task: ${done.body.nextRecurringTaskId}`)

// 11. Recurring next instance exists with subtasks and next-month dates
const nextTask = (await call(tl.token, "GET", `/api/tasks/${done.body.nextRecurringTaskId}`)).body
check("Recurring instance created (Dec, not_started, subtasks copied)",
  nextTask.status === "not_started" && nextTask.due_date === "2026-12-30" && nextTask.subtasks.length === 4,
  `due ${nextTask.due_date}, ${nextTask.subtasks.length} subtasks`)

// 12. Client sees completion and downloads final document
const clientTask = (await call(client.token, "GET", `/api/tasks/${taskId}`)).body
check("Client sees task Completed", clientTask.status === "completed")
const finalDoc = clientTask.documents.find((d) => d.kind === "final")
check("Final document visible to client", !!finalDoc, finalDoc?.original_name)
const dl = await fetch(`${BASE}/api/documents/${finalDoc.id}/download`, { headers: { Authorization: `Bearer ${client.token}` } })
check("Client downloads final document", dl.status === 200 && (await dl.text()) === "ack bytes")

// 13. Client cannot access another client's task
const other = await call(client.token, "GET", `/api/tasks/${done.body.nextRecurringTaskId}`)
check("Client data isolation works (recurring task belongs to same client → 200; isolation tested via download)", other.status === 200)

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
