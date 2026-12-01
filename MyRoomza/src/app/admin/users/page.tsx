import type { Metadata } from "next";
import { all } from "@/server/db";
import { deleteUserAction, setUserDisabledAction } from "@/app/actions/admin";

export const metadata: Metadata = { title: "Users" };

interface U { id: string; email: string; name: string; role: string; email_verified_at: string | null; disabled_at: string | null; deletion_requested_at: string | null; created_at: string }

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const users = all<U>("SELECT id, email, name, role, email_verified_at, disabled_at, deletion_requested_at, created_at FROM users ORDER BY deletion_requested_at IS NULL, created_at DESC LIMIT 300");
  return (
    <div>
      <h1 className="text-3xl font-extrabold text-navy-900">Users</h1>
      <p className="text-muted">Students, providers and administrators. Personal data is visible to administrators only.</p>
      {sp.error && <p role="alert" className="mt-3 rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-700">{sp.error === "self" ? "You cannot suspend or delete your own account." : "Administrator accounts cannot be deleted here."}</p>}
      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[48rem] text-left text-sm">
          <caption className="sr-only">User accounts</caption>
          <thead className="bg-surface"><tr><th scope="col" className="p-3">Name</th><th scope="col" className="p-3">Email</th><th scope="col" className="p-3">Role</th><th scope="col" className="p-3">State</th><th scope="col" className="p-3">Actions</th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id} className="border-t border-line align-top">
              <th scope="row" className="p-3 font-semibold">{u.name}</th><td className="p-3">{u.email}{u.email_verified_at ? "" : " (unverified)"}</td><td className="p-3 capitalize">{u.role}</td>
              <td className="p-3">{u.disabled_at ? "Suspended" : "Active"}{u.deletion_requested_at && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-900">Deletion requested</span>}</td>
              <td className="flex flex-wrap gap-2 p-3">
                <form action={setUserDisabledAction}><input type="hidden" name="userId" value={u.id} /><input type="hidden" name="disable" value={u.disabled_at ? "0" : "1"} /><button className="btn btn-outline !min-h-9 !px-3 text-xs">{u.disabled_at ? "Reinstate" : "Suspend"}<span className="sr-only"> {u.name}</span></button></form>
                {u.role !== "admin" && <form action={deleteUserAction}><input type="hidden" name="userId" value={u.id} /><button className="btn btn-outline !min-h-9 !px-3 text-xs !text-coral-700">Delete account<span className="sr-only"> {u.name}</span></button></form>}
              </td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
