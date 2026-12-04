import { useCallback, useEffect, useState } from "react";
import { Search, ShieldCheck, ShieldOff, Trash2, Users } from "lucide-react";
import toast from "react-hot-toast";
import { http, errorMessage } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../lib/format";
import { Avatar, Badge, EmptyState, Spinner } from "../../components/ui";
import { PageHeader } from "./AdminLayout";

function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState(null);
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(() => {
    http
      .get("/admin/all-users", { params: { q: search || undefined } })
      .then((r) => setUsers(r.data.users))
      .catch((err) => toast.error(errorMessage(err, "Failed to load users")));
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const setRole = async (u, role) => {
    const verb = role === "admin" ? "Make" : "Remove";
    if (!window.confirm(`${verb} ${u.username} ${role === "admin" ? "an admin" : "from admins"}?`)) return;
    try {
      const res = await http.patch(`/admin/users/${u.id}/role`, { role });
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to change role"));
    }
  };

  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.username}?\n\nAll their listings, purchases and messages will be deleted too.`)) return;
    try {
      await http.delete(`/admin/delete-user/${u.id}`);
      toast.success("User deleted");
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to delete user"));
    }
  };

  return (
    <>
      <PageHeader title="Users" subtitle={users ? `${users.length} user(s)` : "Loading..."} />

      <form onSubmit={(e) => { e.preventDefault(); setSearch(q); }} className="card relative mb-5 p-3">
        <Search className="pointer-events-none absolute left-6.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input className="input pl-10" placeholder="Search by name or email..." value={q} onChange={(e) => setQ(e.target.value)} />
      </form>

      {!users ? (
        <Spinner />
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No users found" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-cream-200 text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-center">Listings</th>
                <th className="px-4 py-3 text-center">Purchases</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {users.map((u) => {
                const self = u.id === me.id;
                return (
                  <tr key={u.id} className="hover:bg-cream-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={u.username} />
                        <div className="min-w-0">
                          <p className="font-semibold">{u.username} {self && <span className="text-xs text-slate-400">(you)</span>}</p>
                          <p className="flex items-center gap-1.5 truncate text-xs text-slate-500">
                            {u.email}
                            {u.email_verified ? (
                              <span className="badge bg-emerald-100 px-1.5 text-[10px] text-emerald-700">✓ verified</span>
                            ) : (
                              <span className="badge bg-amber-100 px-1.5 text-[10px] text-amber-700">unverified</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><Badge tone={u.role === "admin" ? "Admin" : "User"}>{u.role}</Badge></td>
                    <td className="px-4 py-3 text-center tabular-nums">{u.listings}</td>
                    <td className="px-4 py-3 text-center tabular-nums">{u.purchases}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(u.created_at)}</td>
                    <td className="px-4 py-3">
                      {!self && (
                        <div className="flex justify-end gap-2">
                          {u.role === "admin" ? (
                            <button onClick={() => setRole(u, "user")} className="btn btn-sm btn-outline">
                              <ShieldOff className="h-3.5 w-3.5" /> Remove admin
                            </button>
                          ) : (
                            <>
                              <button onClick={() => setRole(u, "admin")} className="btn btn-sm btn-outline">
                                <ShieldCheck className="h-3.5 w-3.5" /> Make admin
                              </button>
                              <button onClick={() => remove(u)} className="btn-icon text-red-500 hover:bg-red-50" aria-label={`Delete ${u.username}`}>
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default AdminUsers;
