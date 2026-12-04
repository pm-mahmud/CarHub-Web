import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CarFront, KeyRound, Lock, Pencil, Plus, Receipt, ShoppingBag, Trash2, User } from "lucide-react";
import toast from "react-hot-toast";
import { http, errorMessage } from "../api";
import { useAuth } from "../context/AuthContext";
import { formatDate, shortPrice } from "../lib/format";
import { imageUrl } from "../api";
import CarCard from "../components/CarCard";
import { Avatar, EmptyState, Spinner } from "../components/ui";
import { IconInput } from "./AuthPages";

const TABS = [
  ["listings", "My listings", CarFront],
  ["purchases", "Purchases", ShoppingBag],
  ["orders", "Orders & payments", Receipt],
  ["settings", "Settings", KeyRound],
];

function Account() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([t]) => t === params.get("tab")) ? params.get("tab") : "listings";

  const [me, setMe] = useState(null);
  const [listings, setListings] = useState(null);
  const [purchases, setPurchases] = useState(null);
  const [orders, setOrders] = useState(null);

  const load = useCallback(async () => {
    try {
      const [a, b, c, d] = await Promise.all([
        http.get("/auth/me"),
        http.get(`/cars/user/${user.id}`),
        http.get("/cars/buys/me"),
        http.get("/orders"),
      ]);
      setMe(a.data.user);
      setListings(b.data);
      setPurchases(c.data);
      setOrders(d.data);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to load your account"));
    }
  }, [user.id]);

  useEffect(() => {
    load();
  }, [load]);

  const deleteCar = async (car) => {
    if (!window.confirm(`Delete "${car.name}"? This cannot be undone.`)) return;
    try {
      await http.delete(`/cars/${car.id}`);
      setListings((l) => l.filter((c) => c.id !== car.id));
      toast.success("Listing deleted");
    } catch (err) {
      toast.error(errorMessage(err, "Failed to delete"));
    }
  };

  const active = listings?.filter((c) => !c.sold).length ?? 0;
  const sold = listings?.filter((c) => c.sold).length ?? 0;

  return (
    <div className="container-page py-8">
      {/* Header */}
      <div className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} size="h-16 w-16 text-xl" />
          <div>
            <h1 className="text-2xl font-extrabold">{user.name}</h1>
            <p className="text-sm text-slate-500">
              {user.email} {me && `· Member since ${formatDate(me.created_at)}`}
            </p>
          </div>
        </div>
        <div className="flex gap-6 text-center">
          {[
            [active, "Active"],
            [sold, "Sold"],
            [purchases?.length ?? 0, "Bought"],
          ].map(([n, l]) => (
            <div key={l}>
              <p className="text-2xl font-extrabold">{n}</p>
              <p className="text-xs uppercase tracking-wider text-slate-500">{l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex items-center gap-2 overflow-x-auto border-b border-gold-300/70 scroll-thin">
        {TABS.map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setParams({ tab: key })}
            className={`-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${
              tab === key ? "border-brand text-ink" : "border-transparent text-slate-500 hover:text-ink"
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
        <Link to="/sell" className="btn btn-primary btn-sm ml-auto">
          <Plus className="h-3.5 w-3.5" /> Sell a car
        </Link>
      </div>

      <div className="mt-6">
        {tab === "listings" &&
          (!listings ? (
            <Spinner />
          ) : listings.length === 0 ? (
            <EmptyState icon={CarFront} title="No listings yet" text="Post your first car — it's free and takes a few minutes."
              action={<Link to="/sell" className="btn btn-primary">Sell a car</Link>} />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {listings.map((car) => (
                <CarCard
                  key={car.id}
                  car={car}
                  footer={
                    !car.sold && (
                      <div className="grid grid-cols-2 gap-2">
                        <Link to={`/account/cars/${car.id}/edit`} className="btn btn-sm btn-outline">
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Link>
                        <button onClick={() => deleteCar(car)} className="btn btn-sm border border-red-200 bg-white text-red-600 hover:bg-red-50">
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    )
                  }
                />
              ))}
            </div>
          ))}

        {tab === "purchases" &&
          (!purchases ? (
            <Spinner />
          ) : purchases.length === 0 ? (
            <EmptyState icon={ShoppingBag} title="No purchases yet" text="Cars you buy will show up here."
              action={<Link to="/cars" className="btn btn-primary">Browse cars</Link>} />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {purchases.map((car) => (
                <CarCard key={car.id} car={car}
                  footer={<p className="text-xs text-slate-500">Bought on {formatDate(car.purchased_at)} from {car.username}</p>} />
              ))}
            </div>
          ))}

        {tab === "orders" &&
          (!orders ? (
            <Spinner />
          ) : orders.length === 0 ? (
            <EmptyState icon={Receipt} title="No orders yet" text="Your payments and receipts will show up here."
              action={<Link to="/cars" className="btn btn-primary">Browse cars</Link>} />
          ) : (
            <ul className="card divide-y divide-cream-200">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link to={`/orders/${o.id}`} className="flex items-center gap-4 p-4 transition hover:bg-cream-50">
                    <img src={imageUrl(o.cover)} alt="" className="h-12 w-16 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {o.first_name}
                        {o.item_count > 1 && <span className="text-slate-500"> + {o.item_count - 1} more</span>}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        #{String(o.id).padStart(6, "0")} · {formatDate(o.created_at)} · {o.payment_ref}
                      </p>
                    </div>
                    <span className={`badge ${o.status === "paid" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                      {o.status === "paid" ? "Paid" : "Failed"}
                    </span>
                    <p className="hidden w-28 text-right font-bold sm:block">{shortPrice(o.total)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ))}

        {tab === "settings" && <Settings me={me} />}
      </div>
    </div>
  );
}

function Settings({ me }) {
  const { updateName } = useAuth();
  const [name, setName] = useState(me?.username || "");
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [busy, setBusy] = useState("");

  useEffect(() => {
    if (me) setName(me.username);
  }, [me]);

  const saveName = async (e) => {
    e.preventDefault();
    setBusy("name");
    try {
      const { data } = await http.put("/auth/profile", { username: name });
      updateName(data.name);
      toast.success("Name updated");
    } catch (err) {
      toast.error(errorMessage(err, "Failed to update"));
    } finally {
      setBusy("");
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast.error("New passwords do not match");
    setBusy("pw");
    try {
      await http.put("/auth/password", { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success("Password changed");
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      toast.error(errorMessage(err, "Failed to change password"));
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={saveName} className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 font-bold"><User className="h-4 w-4" /> Profile</h2>
        <label className="block">
          <span className="label">Display name</span>
          <input className="input" required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block">
          <span className="label">Email</span>
          <input className="input" value={me?.email || ""} disabled />
        </label>
        <button disabled={busy === "name"} className="btn btn-dark">{busy === "name" ? "Saving..." : "Save"}</button>
      </form>

      <form onSubmit={savePassword} className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 font-bold"><Lock className="h-4 w-4" /> Change password</h2>
        <label className="block">
          <span className="label">Current password</span>
          <IconInput icon={Lock} type="password" required autoComplete="current-password"
            value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
        </label>
        <label className="block">
          <span className="label">New password</span>
          <IconInput icon={Lock} type="password" required autoComplete="new-password" pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}"
            title="At least 8 characters with uppercase, lowercase and a number"
            value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
        </label>
        <label className="block">
          <span className="label">Confirm new password</span>
          <IconInput icon={Lock} type="password" required autoComplete="new-password"
            value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
        </label>
        <button disabled={busy === "pw"} className="btn btn-dark">{busy === "pw" ? "Saving..." : "Update password"}</button>
      </form>
    </div>
  );
}

export default Account;
