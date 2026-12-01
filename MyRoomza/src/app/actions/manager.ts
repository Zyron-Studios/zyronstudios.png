"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { all, get, run, tx, uid, now } from "@/server/db";
import { audit, clientKey, getUser, rateLimit, requireProvider, type SessionUser } from "@/server/auth";
import { sendEmail, absoluteUrl } from "@/server/email";
import { intIn, isEmail, optStr, str, type ActionState } from "@/server/validate";
import { BACKUP_POWER, ELECTRICITY, FUNDING_TYPES, GENDER_POLICY, NSFAS_GRADES, SA_ROOM_KINDS, SECURITY, TRANSIT, WATER, WIFI } from "@/lib/sa";
import { DOC_STATES, NSFAS_STATUSES, PAYMENT_STATUSES } from "@/server/manager";

function owned(u: SessionUser, id: string) {
  const r = get<{ id: string; name: string; provider_user_id: string | null }>("SELECT id, name, provider_user_id FROM residences WHERE id = ?", id);
  if (!r || (u.role !== "admin" && r.provider_user_id !== u.id)) redirect("/forbidden");
  return r;
}
const inList = <T extends string>(list: readonly T[], v: string): T | null => list.find((x) => x === v) ?? null;
const back = (fd: FormData, fallback: string) => { const b = str(fd, "back", 300); return b.startsWith("/manager") ? b : fallback; };
const withFlag = (path: string, flag: string) => `${path}${path.includes("?") ? "&" : "?"}${flag}`;

/* ---------- student: apply for a bed ---------- */
export async function applyAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await getUser();
  if (!u) return { error: "Please sign in to apply." };
  if (fd.get("website")) return { ok: true, message: "Application sent." }; // honeypot
  if (!rateLimit(`apply:${u.id}`, 10, 86400) || !rateLimit(`apply:ip:${await clientKey()}`, 30, 86400)) return { error: "You have sent several applications today. Please try again tomorrow." };
  const res = get<{ id: string; name: string; provider_user_id: string | null; is_demo: number; status: string }>("SELECT id, name, provider_user_id, is_demo, status FROM residences WHERE id = ?", str(fd, "residenceId", 80));
  if (!res || res.status !== "published") return { error: "This listing is not accepting applications." };
  if (res.is_demo || !res.provider_user_id) return { error: "This is a demo listing, so it has no manager to receive applications. Try the demo chat instead." };
  const fe: Record<string, string> = {};
  const fullName = str(fd, "fullName", 120), email = str(fd, "email", 254), studentNumber = str(fd, "studentNumber", 30);
  const funding = (["NSFAS", "Bursary", "Cash/Parent"] as const).find((f) => f === str(fd, "funding", 20));
  if (fullName.length < 2) fe.fullName = "Enter your full name.";
  if (!isEmail(email)) fe.email = "Enter a valid email address.";
  if (!funding) fe.funding = "Choose how you are funded.";
  if (Object.keys(fe).length) return { fieldErrors: fe };
  const moveIn = /^\d{4}-\d{2}-\d{2}$/.test(str(fd, "moveIn", 10)) ? str(fd, "moveIn", 10) : null;
  const dup = get("SELECT 1 FROM applications WHERE residence_id = ? AND student_user_id = ? AND status IN ('new','docs_requested','waitlisted')", res.id, u.id);
  if (dup) return { error: "You already have an open application for this residence." };
  const id = uid();
  run(`INSERT INTO applications (id, residence_id, student_user_id, full_name, email, student_number, institution, campus, course, year_of_study, funding_source, nsfas_status, sponsor, affordability_note,
       gender, study_style, preferred_room, move_in, doc_id, doc_registration, doc_funding, status, is_demo, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'missing','missing','missing','new',0,?,?)`,
    id, res.id, u.id, fullName, email, optStr(fd, "studentNumber", 30), optStr(fd, "institution", 120), optStr(fd, "campus", 120), optStr(fd, "course", 120), optStr(fd, "year", 40), funding!,
    funding === "NSFAS" ? inList(NSFAS_STATUSES, str(fd, "nsfasStatus", 40)) : null, optStr(fd, "sponsor", 120), optStr(fd, "affordability", 500),
    optStr(fd, "gender", 30), optStr(fd, "studyStyle", 30), optStr(fd, "preferredRoom", 40), moveIn, now(), now());
  void studentNumber;
  const mgr = get<{ email: string }>("SELECT email FROM users WHERE id = ? AND disabled_at IS NULL", res.provider_user_id);
  if (mgr) after(() => sendEmail(mgr.email, `New bed application for ${res.name}`, `${fullName} applied for a bed at "${res.name}" (${funding}).\n\nReview it here:\n${absoluteUrl("/manager/applications?open=" + id)}`));
  return { ok: true, message: "Application sent. The manager will review it and reply by email or chat." };
}

/* ---------- manager: property SA details ---------- */
export async function saveSaAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireProvider();
  const r = owned(u, str(fd, "residenceId", 80));
  const accredited = fd.get("nsfasAccredited") === "on";
  const number = optStr(fd, "nsfasNumber", 60), grade = inList(NSFAS_GRADES, str(fd, "nsfasGrade", 2));
  const topUpRaw = str(fd, "nsfasTopUp", 8);
  const topUp = topUpRaw === "" ? null : intIn(topUpRaw, 0, 20000);
  const fe: Record<string, string> = {};
  if (accredited && !number) fe.nsfasNumber = "An accreditation number is needed to show as NSFAS-accredited. Without it the listing is shown as unconfirmed.";
  if (topUpRaw !== "" && topUp == null) fe.nsfasTopUp = "Enter a monthly top-up between 0 and 20000.";
  if (Object.keys(fe).length) return { fieldErrors: fe };
  const many = <T extends string>(list: readonly T[], k: string) => fd.getAll(k).map(String).filter((v): v is T => (list as readonly string[]).includes(v));
  const walk = intIn(str(fd, "walkingMinutes", 4), 0, 240), shuttle = intIn(str(fd, "shuttleStopM", 6), 0, 20000);
  const km = Number(str(fd, "distanceKm", 6)); 
  run(`INSERT INTO residence_sa (residence_id, campus, nsfas_accredited, nsfas_number, nsfas_grade, funding_types, nsfas_topup, deposit_note, wifi, electricity, water, backup_power, security,
       transit_mode, walking_minutes, distance_km, shuttle_stop_m, gender_policy, room_kinds, is_demo, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,?)
       ON CONFLICT(residence_id) DO UPDATE SET campus=excluded.campus, nsfas_accredited=excluded.nsfas_accredited, nsfas_number=excluded.nsfas_number, nsfas_grade=excluded.nsfas_grade,
       funding_types=excluded.funding_types, nsfas_topup=excluded.nsfas_topup, deposit_note=excluded.deposit_note, wifi=excluded.wifi, electricity=excluded.electricity, water=excluded.water,
       backup_power=excluded.backup_power, security=excluded.security, transit_mode=excluded.transit_mode, walking_minutes=excluded.walking_minutes, distance_km=excluded.distance_km,
       shuttle_stop_m=excluded.shuttle_stop_m, gender_policy=excluded.gender_policy, room_kinds=excluded.room_kinds, is_demo=0, updated_at=excluded.updated_at`,
    r.id, optStr(fd, "campus", 120), accredited ? 1 : 0, accredited ? number : null, accredited ? grade : null, JSON.stringify(many(FUNDING_TYPES, "funding")), accredited ? topUp : null,
    optStr(fd, "depositNote", 200), inList(WIFI, str(fd, "wifi", 60)), inList(ELECTRICITY, str(fd, "electricity", 60)), inList(WATER, str(fd, "water", 60)), inList(BACKUP_POWER, str(fd, "backupPower", 80)),
    JSON.stringify(many(SECURITY, "security")), inList(TRANSIT, str(fd, "transitMode", 60)), walk, Number.isFinite(km) && km > 0 && km < 500 ? km : null, shuttle,
    inList(GENDER_POLICY, str(fd, "genderPolicy", 40)), JSON.stringify(many(SA_ROOM_KINDS, "roomKinds")), now());
  audit(u, "manager.sa_saved", "residence", r.id);
  return { ok: true, message: "Details saved. They now appear on your listing and in student filters." };
}

/* ---------- manager: beds ---------- */
export async function addBedsAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const r = owned(u, str(fd, "residenceId", 80));
  const to = back(fd, `/manager/properties/${r.id}`);
  const unit = str(fd, "unit", 60), count = intIn(str(fd, "count", 3), 1, 12), price = intIn(str(fd, "price", 7), 0, 100000);
  const kind = inList(SA_ROOM_KINDS, str(fd, "roomKind", 40));
  if (!unit || !count) redirect(withFlag(to, "error=bed"));
  const have = get<{ n: number }>("SELECT COUNT(*) AS n FROM beds WHERE residence_id = ?", r.id)?.n ?? 0;
  if (have + count > 400) redirect(withFlag(to, "error=limit"));
  tx(() => { for (let i = 1; i <= count; i++) run("INSERT INTO beds (id, residence_id, unit, label, room_kind, price_zar, status, is_demo, created_at) VALUES (?,?,?,?,?,?, 'vacant', 0, ?)", uid(), r.id, unit, `${unit} - Bed ${i}`, kind, price, now()); });
  redirect(withFlag(to, "added=1"));
}

export async function generateBedsAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const r = owned(u, str(fd, "residenceId", 80));
  const to = back(fd, `/manager/properties/${r.id}`);
  if (get("SELECT 1 FROM beds WHERE residence_id = ? AND is_demo = 0", r.id)) redirect(withFlag(to, "error=hasbeds"));
  const rooms = all<{ label: string; type: string; price_zar: number; occupancy: number | null; available: number | null }>("SELECT label, type, price_zar, occupancy, available FROM room_types WHERE residence_id = ?", r.id);
  let made = 0;
  tx(() => {
    for (const rm of rooms) {
      const units = Math.max(1, Math.min(20, rm.available ?? 1)), per = Math.max(1, Math.min(4, rm.occupancy ?? 1));
      for (let n = 1; n <= units; n++) for (let b = 1; b <= per && made < 300; b++) { run("INSERT INTO beds (id, residence_id, unit, label, room_kind, price_zar, status, is_demo, created_at) VALUES (?,?,?,?,?,?, 'vacant', 0, ?)", uid(), r.id, `${rm.label} ${n}`, `${rm.label} ${n} - Bed ${b}`, null, rm.price_zar, now()); made++; }
    }
  });
  redirect(withFlag(to, made ? "generated=1" : "error=norooms"));
}

export async function setBedStatusAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const bed = get<{ id: string; residence_id: string; status: string }>("SELECT id, residence_id, status FROM beds WHERE id = ?", str(fd, "bedId", 80));
  if (!bed) redirect("/manager");
  owned(u, bed.residence_id);
  const to = back(fd, `/manager/properties/${bed.residence_id}`);
  const next = inList(["vacant", "reserved"] as const, str(fd, "to", 10));
  if (!next) redirect(to);
  if (bed.status === "occupied") redirect(withFlag(to, "error=occupied")); // an occupied bed is freed by ending the tenant's lease
  run("UPDATE beds SET status = ? WHERE id = ?", next, bed.id);
  redirect(to);
}

export async function deleteBedAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const bed = get<{ id: string; residence_id: string; status: string }>("SELECT id, residence_id, status FROM beds WHERE id = ?", str(fd, "bedId", 80));
  if (!bed) redirect("/manager");
  owned(u, bed.residence_id);
  const to = back(fd, `/manager/properties/${bed.residence_id}`);
  if (bed.status === "occupied") redirect(withFlag(to, "error=occupied"));
  run("DELETE FROM beds WHERE id = ?", bed.id);
  redirect(to);
}

/* ---------- manager: application decisions ---------- */
function leaseDates(moveIn: string | null) {
  const start = moveIn && !Number.isNaN(Date.parse(moveIn)) ? moveIn : `${new Date().getFullYear() + (new Date().getMonth() >= 10 ? 1 : 0)}-02-01`;
  const y = Number(start.slice(0, 4)), endThis = `${y}-11-30`;
  return { start, end: start > endThis ? `${y + 1}-11-30` : endThis };
}

export async function applicationAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const a = get<{ id: string; residence_id: string; full_name: string; email: string | null; student_number: string | null; funding_source: string; status: string; move_in: string | null; doc_id: string; doc_registration: string; doc_funding: string }>(
    "SELECT id, residence_id, full_name, email, student_number, funding_source, status, move_in, doc_id, doc_registration, doc_funding FROM applications WHERE id = ?", str(fd, "applicationId", 80));
  if (!a) redirect("/manager/applications");
  const res = owned(u, a.residence_id);
  const to = back(fd, `/manager/applications?open=${a.id}`);
  const intent = str(fd, "intent", 20);
  const mail = (subject: string, text: string) => { if (a.email) after(() => sendEmail(a.email!, subject, text)); };

  if (intent === "docs") {
    const d = (k: string, cur: string) => inList(DOC_STATES, str(fd, k, 10)) ?? cur;
    run("UPDATE applications SET doc_id = ?, doc_registration = ?, doc_funding = ?, updated_at = ? WHERE id = ?", d("docId", a.doc_id), d("docReg", a.doc_registration), d("docFunding", a.doc_funding), now(), a.id);
    redirect(withFlag(to, "saved=docs"));
  }
  if (a.status === "approved") redirect(withFlag(to, "error=done"));
  if (intent === "approve") {
    const bedId = str(fd, "bedId", 80);
    const bed = get<{ id: string; status: string }>("SELECT id, status FROM beds WHERE id = ? AND residence_id = ?", bedId, a.residence_id);
    if (!bed || bed.status === "occupied") redirect(withFlag(to, "error=bed"));
    const { start, end } = leaseDates(a.move_in);
    tx(() => {
      run("UPDATE beds SET status = 'occupied' WHERE id = ?", bed!.id);
      run("UPDATE applications SET status = 'approved', bed_id = ?, decline_reason = NULL, updated_at = ? WHERE id = ?", bed!.id, now(), a.id);
      run(`INSERT INTO tenants (id, residence_id, bed_id, application_id, full_name, student_number, funding_source, payment_status, lease_signed, deposit_paid, lease_start, lease_end, status, is_demo, created_at)
           VALUES (?,?,?,?,?,?,?,?,0,0,?,?, 'active', 0, ?)`, uid(), a.residence_id, bed!.id, a.id, a.full_name, a.student_number, a.funding_source, a.funding_source === "NSFAS" ? "NSFAS Portal Assigned" : "Payment Pending", start, end, now());
    });
    mail(`Your application for ${res.name} was approved`, `Good news: ${res.name} has approved your application and assigned you a bed. They will contact you about the lease.\n\nNever pay before you have a written lease.`);
    audit(u, "manager.application_approved", "application", a.id);
    redirect(withFlag(to, "saved=approved"));
  }
  if (intent === "request_docs") {
    const missing = [a.doc_id !== "verified" && "certified ID", a.doc_registration !== "verified" && "proof of registration or acceptance letter", a.doc_funding !== "verified" && "proof of funding"].filter(Boolean);
    run("UPDATE applications SET status = 'docs_requested', updated_at = ? WHERE id = ?", now(), a.id);
    mail(`Documents needed for ${res.name}`, `${res.name} needs the following to continue your application: ${missing.join(", ") || "no further documents"}.\n\nReply to them in your MyRoomza messages.`);
    redirect(withFlag(to, "saved=docs_requested"));
  }
  if (intent === "waitlist") {
    run("UPDATE applications SET status = 'waitlisted', updated_at = ? WHERE id = ?", now(), a.id);
    mail(`You are on the waitlist for ${res.name}`, `${res.name} has put you on the waitlist. They will contact you if a bed opens up.`);
    redirect(withFlag(to, "saved=waitlisted"));
  }
  if (intent === "decline") {
    const reason = str(fd, "reason", 300);
    if (reason.length < 3) redirect(withFlag(to, "error=reason"));
    run("UPDATE applications SET status = 'declined', decline_reason = ?, updated_at = ? WHERE id = ?", reason, now(), a.id);
    mail(`Update on your application for ${res.name}`, `${res.name} was not able to offer you a bed. Reason given: ${reason}\n\nYou can keep searching on MyRoomza.`);
    redirect(withFlag(to, "saved=declined"));
  }
  redirect(to);
}

/* ---------- manager: tenants ---------- */
function ownedTenant(u: SessionUser, id: string) {
  const t = get<{ id: string; residence_id: string; bed_id: string | null; status: string }>("SELECT id, residence_id, bed_id, status FROM tenants WHERE id = ?", id);
  if (!t) redirect("/manager/tenants");
  owned(u, t.residence_id);
  return t;
}
export async function updateTenantAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const t = ownedTenant(u, str(fd, "tenantId", 80));
  const to = back(fd, `/manager/tenants?open=${t.id}`);
  const ok = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
  run("UPDATE tenants SET payment_status = ?, lease_signed = ?, deposit_paid = ?, lease_start = ?, lease_end = ?, next_of_kin = ?, notes = ? WHERE id = ?",
    inList(PAYMENT_STATUSES, str(fd, "payment", 40)) ?? "Payment Pending", fd.get("leaseSigned") === "on" ? 1 : 0, fd.get("depositPaid") === "on" ? 1 : 0,
    ok(str(fd, "leaseStart", 10)), ok(str(fd, "leaseEnd", 10)), optStr(fd, "nextOfKin", 200), optStr(fd, "notes", 1000), t.id);
  redirect(withFlag(to, "saved=1"));
}
export async function endLeaseAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const t = ownedTenant(u, str(fd, "tenantId", 80));
  tx(() => { run("UPDATE tenants SET status = 'ended' WHERE id = ?", t.id); if (t.bed_id) run("UPDATE beds SET status = 'vacant' WHERE id = ?", t.bed_id); });
  audit(u, "manager.lease_ended", "tenant", t.id);
  redirect("/manager/tenants?ended=1");
}

/* ---------- manager: profile ---------- */
export async function saveManagerProfileAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireProvider();
  const entity = inList(["company", "individual"] as const, str(fd, "entity", 12));
  run(`INSERT INTO manager_profiles (user_id, entity_type, registration_no, accreditation_note, updated_at) VALUES (?,?,?,?,?)
       ON CONFLICT(user_id) DO UPDATE SET entity_type=excluded.entity_type, registration_no=excluded.registration_no, accreditation_note=excluded.accreditation_note, updated_at=excluded.updated_at`,
    u.id, entity, optStr(fd, "registrationNo", 60), optStr(fd, "accreditationNote", 400), now());
  return { ok: true, message: "Profile saved." };
}

/* ---------- manager: sample data (labelled, removable) ---------- */
const SAMPLE_NAMES = ["Sample Student A", "Sample Student B", "Sample Student C", "Sample Student D", "Sample Student E", "Sample Student F"];
export async function loadSampleDataAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const r = owned(u, str(fd, "residenceId", 80));
  const to = back(fd, "/manager");
  if (get("SELECT 1 FROM beds WHERE residence_id = ? AND is_demo = 1", r.id)) redirect(withFlag(to, "sample=exists"));
  tx(() => {
    const bedIds: string[] = [];
    for (const [unit, kind, price] of [["Sample Unit 1", "Single En-suite", 4900], ["Sample Unit 2", "2-Sleeper Sharing", 3600], ["Sample Unit 3", "Single Shared Bath", 4200]] as const) {
      for (let b = 1; b <= (unit === "Sample Unit 2" ? 2 : 1) + 1; b++) {
        const id = uid(); bedIds.push(id);
        run("INSERT INTO beds (id, residence_id, unit, label, room_kind, price_zar, status, is_demo, created_at) VALUES (?,?,?,?,?,?, 'vacant', 1, ?)", id, r.id, unit, `${unit} - Bed ${b}`, kind, price, now());
      }
    }
    // Three sample tenants occupy beds; six sample applications span every status.
    SAMPLE_NAMES.slice(0, 3).forEach((name, i) => {
      run("UPDATE beds SET status = 'occupied' WHERE id = ?", bedIds[i]);
      run(`INSERT INTO tenants (id, residence_id, bed_id, full_name, student_number, funding_source, payment_status, lease_signed, deposit_paid, lease_start, lease_end, next_of_kin, notes, status, is_demo, created_at)
           VALUES (?,?,?,?,?,?,?,?,?, '2026-02-01', '2026-11-30', 'Sample guardian, 000 000 0000', 'Sample tenant record.', 'active', 1, ?)`,
        uid(), r.id, bedIds[i], name, `SAMPLE${100 + i}`, i === 0 ? "NSFAS" : i === 1 ? "Bursary" : "Cash/Parent", ["Rent Up to Date", "NSFAS Portal Assigned", "Arrears"][i], i < 2 ? 1 : 0, i === 1 ? 1 : 0, now());
    });
    const specs: [string, string, string, string, string, string, string][] = [
      ["new", "NSFAS", "Provisionally Funded", "missing", "pending", "pending", "1st Year"], ["new", "Cash/Parent", "", "verified", "verified", "pending", "Senior"],
      ["docs_requested", "NSFAS", "Confirmed Funded", "verified", "missing", "missing", "2nd Year"], ["waitlisted", "Bursary", "", "verified", "verified", "verified", "Postgrad"],
      ["new", "NSFAS", "Appeal Pending", "pending", "pending", "missing", "1st Year"], ["declined", "Cash/Parent", "", "verified", "verified", "missing", "Senior"],
    ];
    specs.forEach(([status, funding, nsfas, di, dr, df, year], i) => {
      run(`INSERT INTO applications (id, residence_id, full_name, student_number, institution, campus, course, year_of_study, funding_source, nsfas_status, sponsor, affordability_note, gender, study_style, preferred_room, move_in,
           doc_id, doc_registration, doc_funding, status, decline_reason, is_demo, created_at, updated_at)
           VALUES (?,?,?,?, 'Sample University', 'Sample Campus', ?, ?, ?, ?, ?, ?, ?, ?, ?, '2027-02-01', ?,?,?,?,?, 1, ?, ?)`,
        uid(), r.id, `Sample Applicant ${i + 1}`, `SAMPLE${200 + i}`, ["BCom Accounting", "Diploma in IT", "BSc Engineering", "LLB", "BEd", "BA Design"][i], year, funding, nsfas || null,
        funding === "Bursary" ? "Sample Bursary Fund" : null, funding === "Cash/Parent" ? "Sample: parent confirms they can pay monthly." : null,
        i % 2 ? "Female" : "Male", i % 3 ? "Quiet" : "Social", ["Single En-suite", "2-Sleeper Sharing", "Single Shared Bath"][i % 3], di, dr, df, status, status === "declined" ? "Sample: no bed matched the request." : null, now(), now());
    });
  });
  redirect(withFlag(to, "sample=loaded"));
}
export async function clearSampleDataAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const r = owned(u, str(fd, "residenceId", 80));
  tx(() => {
    run("DELETE FROM tenants WHERE residence_id = ? AND is_demo = 1", r.id);
    run("DELETE FROM applications WHERE residence_id = ? AND is_demo = 1", r.id);
    run("DELETE FROM beds WHERE residence_id = ? AND is_demo = 1", r.id);
  });
  redirect(withFlag(back(fd, "/manager"), "sample=cleared"));
}
