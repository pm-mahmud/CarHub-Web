import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CarFront, Eye, Pencil, PlusCircle, Search, Star, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { http, imageUrl, errorMessage } from "../../api";
import { formatDate, shortPrice } from "../../lib/format";
import { Badge, EmptyState, Pagination, Spinner } from "../../components/ui";
import { PageHeader } from "./AdminLayout";

const STATUS = [
  ["", "All"],
  ["available", "Available"],
  ["sold", "Sold"],
];

function AdminCars() {
  const [params, setParams] = useSearchParams();
  const query = useMemo(() => Object.fromEntries(params.entries()), [params]);
  const [data, setData] = useState(null);
  const [q, setQ] = useState(query.q || "");

  const load = useCallback(() => {
    http
      .get("/admin/all-cars", { params: { limit: 15, ...query } })
      .then((r) => setData(r.data))
      .catch((err) => toast.error(errorMessage(err, "Failed to load cars")));
  }, [query]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const update = (changes) => {
    const next = { ...query, ...changes };
    if (!("page" in changes)) delete next.page;
    Object.keys(next).forEach((k) => !next[k] && delete next[k]);
    setParams(next);
  };

  const toggleFeatured = async (car) => {
    try {
      const res = await http.patch(`/admin/cars/${car.id}/featured`, { featured: !car.featured });
      toast.success(res.data.message);
      setData((d) => ({ ...d, cars: d.cars.map((c) => (c.id === car.id ? { ...c, featured: !car.featured } : c)) }));
    } catch (err) {
      toast.error(errorMessage(err, "Failed to update"));
    }
  };

  const remove = async (car) => {
    const warn = car.sold ? "\n\nThis car was sold — its purchase record will also be deleted." : "";
    if (!window.confirm(`Delete "${car.name}" permanently?${warn}`)) return;
    try {
      await http.delete(`/admin/cars/${car.id}`);
      toast.success("Car deleted");
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to delete"));
    }
  };

  return (
    <>
      <PageHeader
        title="Cars"
        subtitle={data ? `${data.total} car(s)` : "Loading..."}
        action={
          <Link to="/admin/cars/new" className="btn btn-primary">
            <PlusCircle className="h-4 w-4" /> Add car
          </Link>
        }
      />

      <div className="card mb-5 flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <form onSubmit={(e) => { e.preventDefault(); update({ q }); }} className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search by title, brand, model, city..." value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
        <div className="flex gap-1 rounded-full bg-cream-200 p-1">
          {STATUS.map(([v, l]) => (
            <button key={v} onClick={() => update({ status: v })}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                (query.status || "") === v ? "bg-white shadow-sm" : "text-slate-600 hover:text-ink"
              }`}>
              {l}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 px-2 text-sm font-medium">
          <input type="checkbox" className="h-4 w-4 accent-brand" checked={query.featured === "1"}
            onChange={(e) => update({ featured: e.target.checked ? "1" : "" })} />
          Featured
        </label>
      </div>

      {!data ? (
        <Spinner />
      ) : data.cars.length === 0 ? (
        <EmptyState icon={CarFront} title="No cars found" text="Try another search or add a new car."
          action={<Link to="/admin/cars/new" className="btn btn-primary">Add car</Link>} />
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-cream-200 text-left text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Car</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Seller</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-center">Featured</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {data.cars.map((car) => (
                  <tr key={car.id} className="transition hover:bg-cream-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={imageUrl(car.image)} alt="" className="h-12 w-16 rounded-lg object-cover" />
                        <div className="min-w-0">
                          <p className="max-w-64 truncate font-semibold">{car.name}</p>
                          <p className="text-xs text-slate-500">
                            #{car.id} · {[car.brand, car.year, car.body_type].filter(Boolean).join(" · ")} · {formatDate(car.created_at)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-bold">{shortPrice(car.price)}</td>
                    <td className="px-4 py-3 text-slate-600">{car.username}</td>
                    <td className="px-4 py-3"><Badge>{car.sold ? "Sold" : "Available"}</Badge></td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => toggleFeatured(car)} aria-pressed={Boolean(car.featured)}
                        aria-label={car.featured ? "Remove from featured" : "Mark as featured"}
                        className="btn-icon">
                        <Star className={`h-5 w-5 ${car.featured ? "fill-gold-500 text-gold-500" : "text-slate-300"}`} />
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link to={`/cars/${car.id}`} className="btn-icon text-slate-500" aria-label="View on site" target="_blank">
                          <Eye className="h-4 w-4" />
                        </Link>
                        <Link to={`/admin/cars/${car.id}/edit`} className="btn-icon text-slate-500" aria-label="Edit">
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <button onClick={() => remove(car)} className="btn-icon text-red-500 hover:bg-red-50" aria-label="Delete">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => update({ page: String(p) })} />
        </>
      )}
    </>
  );
}

export default AdminCars;
