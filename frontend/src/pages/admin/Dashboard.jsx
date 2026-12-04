import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeDollarSign,
  CarFront,
  CircleCheck,
  MessageCircle,
  PlusCircle,
  Star,
  Users,
  Warehouse,
} from "lucide-react";
import toast from "react-hot-toast";
import { http, imageUrl, errorMessage } from "../../api";
import { shortPrice, timeAgo } from "../../lib/format";
import { Badge, Spinner } from "../../components/ui";
import { PageHeader } from "./AdminLayout";

function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    http
      .get("/admin/stats")
      .then((r) => setData(r.data))
      .catch((err) => toast.error(errorMessage(err, "Failed to load stats")));
  }, []);

  if (!data) return <Spinner />;
  const c = data.counts;

  const tiles = [
    [CarFront, "Total cars", c.cars, `${c.available} available`, "/admin/cars"],
    [CircleCheck, "Cars sold", c.sold, `${shortPrice(c.salesValue)} in sales · ${c.paidOrders} paid / ${c.failedPayments} failed payments`, "/admin/purchases"],
    [Users, "Users", c.users, `${c.newUsers} new this week · ${c.admins} admin`, "/admin/users"],
    [Star, "Featured", c.featured, "Shown on homepage", "/admin/cars?featured=1"],
    [Warehouse, "Inventory value", shortPrice(c.inventoryValue), "Unsold cars", "/admin/cars?status=available"],
    [MessageCircle, "Messages", c.messages, "Buyer ↔ seller chats", null],
  ];
  const maxBrand = Math.max(...data.byBrand.map((b) => b.count), 1);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of your marketplace."
        action={
          <Link to="/admin/cars/new" className="btn btn-primary">
            <PlusCircle className="h-4 w-4" /> Add car
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map(([Icon, label, value, hint, to]) => {
          const body = (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-500">{label}</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream-200">
                  <Icon className="h-4 w-4 text-ink" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold tracking-tight">{value}</p>
              <p className="mt-1 text-xs text-slate-500">{hint}</p>
            </>
          );
          return to ? (
            <Link key={label} to={to} className="card p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
              {body}
            </Link>
          ) : (
            <div key={label} className="card p-5">{body}</div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        {/* Cars by brand — single series, ekta rong */}
        <section className="card p-5">
          <h2 className="font-bold">Cars by brand</h2>
          <p className="text-xs text-slate-500">All listings, top 8 brands</p>
          <ul className="mt-5 space-y-3">
            {data.byBrand.map((b) => (
              <li key={b.name} className="group grid grid-cols-[110px_1fr_32px] items-center gap-3 text-sm" title={`${b.name}: ${b.count} car(s)`}>
                <span className="truncate font-medium text-slate-700">{b.name}</span>
                <span className="h-2.5 rounded-full bg-cream-200">
                  <span
                    className="block h-full rounded-full bg-brand transition group-hover:bg-brand-dark"
                    style={{ width: `${(b.count / maxBrand) * 100}%` }}
                  />
                </span>
                <span className="text-right font-semibold tabular-nums text-ink">{b.count}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Recent sales</h2>
            <Link to="/admin/purchases" className="text-xs font-semibold text-brand hover:underline">View all</Link>
          </div>
          {data.recentSales.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">No sales yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-cream-200">
              {data.recentSales.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-3">
                  <img src={imageUrl(s.image)} alt="" className="h-11 w-14 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{s.car_name}</p>
                    <p className="truncate text-xs text-slate-500">{s.buyer} bought from {s.seller}</p>
                  </div>
                  <div className="text-right">
                    <p className="flex items-center gap-1 text-sm font-bold"><BadgeDollarSign className="h-3.5 w-3.5 text-emerald-600" />{shortPrice(s.price)}</p>
                    <p className="text-xs text-slate-400">{timeAgo(s.purchased_at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card mt-6 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Latest listings</h2>
          <Link to="/admin/cars" className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
            Manage cars <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <ul className="mt-4 divide-y divide-cream-200">
          {data.recentCars.map((car) => (
            <li key={car.id} className="flex items-center gap-3 py-3">
              <img src={imageUrl(car.image)} alt="" className="h-11 w-14 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <Link to={`/admin/cars/${car.id}/edit`} className="truncate text-sm font-semibold hover:text-brand">{car.name}</Link>
                <p className="text-xs text-slate-500">by {car.username} · {timeAgo(car.created_at)}</p>
              </div>
              <Badge>{car.sold ? "Sold" : "Available"}</Badge>
              <p className="w-24 text-right text-sm font-bold">{shortPrice(car.price)}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default Dashboard;
