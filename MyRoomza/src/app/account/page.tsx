import type { Metadata } from "next";
import Link from "next/link";
import { ProfileForm, PasswordForm } from "@/components/AuthForms";
import { requireUser } from "@/server/auth";
import { all, get } from "@/server/db";
import { getInstitutions } from "@/lib/repo";
import { requestDeletionAction, resendVerificationAction } from "@/app/actions/auth";

export const metadata: Metadata = { title: "My account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ deletion?: string }> }) {
  const u = await requireUser("/account");
  const sp = await searchParams;
  const profile = get<{ institution_slug: string | null }>("SELECT institution_slug FROM student_profiles WHERE user_id = ?", u.id);
  const row = get<{ deletion_requested_at: string | null }>("SELECT deletion_requested_at FROM users WHERE id = ?", u.id);
  const enquiries = all<{ id: string; created_at: string; residence: string; slug: string }>(
    "SELECT e.id, e.created_at, r.name AS residence, r.slug FROM enquiries e JOIN residences r ON r.id = e.residence_id WHERE e.user_id = ? ORDER BY e.created_at DESC LIMIT 25", u.id);
  const deletion = row?.deletion_requested_at || sp.deletion;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold text-navy-900">My account</h1>
      <p className="mt-1 text-muted">{u.email} · {u.role}</p>

      <Link href="/account/profile" className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-royal-100 bg-royal-50 p-4 text-sm font-semibold text-navy-900 hover:bg-royal-100">
        <span>Add a photo, what you study and more to your profile</span><span className="text-royal-700">Edit my profile →</span>
      </Link>

      {!u.emailVerified && (
        <div role="status" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-royal-50 p-4 text-sm">
          <span>Your email address is not verified yet. Check your inbox for the link, or request another.</span>
          <form action={resendVerificationAction}><button className="btn btn-outline !min-h-10">Resend verification email</button></form>
        </div>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="card p-6" aria-labelledby="p-h"><h2 id="p-h" className="text-lg font-bold text-navy-900">Profile</h2>
          <div className="mt-4"><ProfileForm name={u.name} role={u.role} institution={profile?.institution_slug ?? ""} institutions={getInstitutions().map((i) => ({ slug: i.slug, name: i.name }))} /></div></section>
        <section className="card p-6" aria-labelledby="pw-h"><h2 id="pw-h" className="text-lg font-bold text-navy-900">Password</h2>
          <div className="mt-4"><PasswordForm /></div></section>
      </div>

      <section className="card mt-6 p-6" aria-labelledby="enq-h">
        <h2 id="enq-h" className="text-lg font-bold text-navy-900">My enquiries</h2>
        {enquiries.length ? (
          <ul className="mt-3 divide-y divide-line text-sm">
            {enquiries.map((e) => <li key={e.id} className="flex justify-between gap-3 py-2"><Link className="font-semibold text-royal-700 underline" href={`/residences/${e.slug}`}>{e.residence}</Link><span className="text-muted">{new Date(e.created_at).toLocaleDateString("en-ZA")}</span></li>)}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">You haven&apos;t sent any enquiries while signed in.</p>}
      </section>

      <section className="card mt-6 p-6" aria-labelledby="priv-h">
        <h2 id="priv-h" className="text-lg font-bold text-navy-900">Privacy and your data</h2>
        <p className="mt-1 text-sm text-muted">You can ask us to delete your account and personal information. See the <Link className="font-semibold text-royal-700 underline" href="/legal/popia">POPIA notice</Link> for your rights.</p>
        {deletion ? <p role="status" className="mt-3 rounded-xl bg-royal-50 p-3 text-sm font-semibold text-navy-900">Deletion requested. An administrator will process it.</p>
          : <form action={requestDeletionAction} className="mt-3"><button className="btn btn-outline !border-coral-600 text-coral-700">Request account deletion</button></form>}
      </section>
    </div>
  );
}
