import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CarFront, Search, SlidersHorizontal, X } from "lucide-react";
import toast from "react-hot-toast";
import { http, errorMessage } from "../api";
import CarCard from "../components/CarCard";
import { EmptyState, Pagination, Spinner } from "../components/ui";

const FILTER_KEYS = [
  "q", "brand", "body_type", "fuel_type", "transmission", "car_condition",
  "location", "minPrice", "maxPrice", "minYear", "maxYear", "featured",
];

const SORTS = [
  ["newest", "Newest first"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["year_desc", "Year: newest model"],
  ["mileage_asc", "Mileage: lowest"],
];

// Shob filter URL e thake (?brand=BMW&body_type=SUV) — link share korle eki result.
function Cars() {
  const [params, setParams] = useSearchParams();
  const [meta, setMeta] = useState(null);
  const [data, setData] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [q, setQ] = useState(params.get("q") || "");

  const query = useMemo(() => Object.fromEntries(params.entries()), [params]);
  const page = Number(query.page) || 1;

  useEffect(() => {
    http.get("/cars/meta").then((r) => setMeta(r.data)).catch(() => {});
  }, []);

  // Chip theke search muche dile input box o khali hobe.
  useEffect(() => {
    setQ(params.get("q") || "");
  }, [params]);

  useEffect(() => {
    setData(null);
    http
      .get("/cars", { params: { limit: 12, ...query } })
      .then((r) => setData(r.data))
      .catch((err) => {
        toast.error(errorMessage(err, "Failed to load cars"));
        setData({ cars: [], total: 0, totalPages: 1 });
      });
  }, [query]);

  const update = (changes) => {
    const next = { ...query, ...changes };
    if (!("page" in changes)) delete next.page;
    Object.keys(next).forEach((k) => (next[k] === "" || next[k] == null) && delete next[k]);
    setParams(next);
    if ("page" in changes) window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearAll = () => {
    setQ("");
    setParams(query.sort ? { sort: query.sort } : {});
  };

  const active = FILTER_KEYS.filter((k) => query[k]);
  const opts = meta?.options || {};

  const filterPanel = (
    <div className="space-y-5">
      <Field label="Brand">
        <select className="input" value={query.brand || ""} onChange={(e) => update({ brand: e.target.value })}>
          <option value="">All brands</option>
          {(meta?.brands || []).map((b) => (
            <option key={b.name} value={b.name}>
              {b.name} ({b.count})
            </option>
          ))}
        </select>
      </Field>

      <Field label="Body type">
        <div className="flex flex-wrap gap-2">
          {(opts.body_type || []).map((b) => (
            <Toggle key={b} on={query.body_type === b} onClick={() => update({ body_type: query.body_type === b ? "" : b })}>
              {b}
            </Toggle>
          ))}
        </div>
      </Field>

      <Field label="Price (৳)">
        <div className="grid grid-cols-2 gap-2">
          <input className="input" type="number" min="0" placeholder="Min" defaultValue={query.minPrice || ""}
            key={`min-${query.minPrice || ""}`}
            onBlur={(e) => e.target.value !== (query.minPrice || "") && update({ minPrice: e.target.value })} />
          <input className="input" type="number" min="0" placeholder="Max" defaultValue={query.maxPrice || ""}
            key={`max-${query.maxPrice || ""}`}
            onBlur={(e) => e.target.value !== (query.maxPrice || "") && update({ maxPrice: e.target.value })} />
        </div>
      </Field>

      <Field label="Model year">
        <div className="grid grid-cols-2 gap-2">
          <input className="input" type="number" placeholder="From" defaultValue={query.minYear || ""}
            key={`miny-${query.minYear || ""}`}
            onBlur={(e) => e.target.value !== (query.minYear || "") && update({ minYear: e.target.value })} />
          <input className="input" type="number" placeholder="To" defaultValue={query.maxYear || ""}
            key={`maxy-${query.maxYear || ""}`}
            onBlur={(e) => e.target.value !== (query.maxYear || "") && update({ maxYear: e.target.value })} />
        </div>
      </Field>

      {[
        ["fuel_type", "Fuel"],
        ["transmission", "Transmission"],
        ["car_condition", "Condition"],
      ].map(([key, label]) => (
        <Field key={key} label={label}>
          <div className="flex flex-wrap gap-2">
            {(opts[key] || []).map((v) => (
              <Toggle key={v} on={query[key] === v} onClick={() => update({ [key]: query[key] === v ? "" : v })}>
                {v}
              </Toggle>
            ))}
          </div>
        </Field>
      ))}

      <Field label="Location">
        <select className="input" value={query.location || ""} onChange={(e) => update({ location: e.target.value })}>
          <option value="">Anywhere</option>
          {(meta?.locations || []).map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </Field>

      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          className="h-4 w-4 accent-brand"
          checked={query.featured === "1"}
          onChange={(e) => update({ featured: e.target.checked ? "1" : "" })}
        />
        Featured cars only
      </label>
    </div>
  );

  return (
    <div className="container-page py-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Marketplace</p>
          <h1 className="section-title mt-1">Browse cars</h1>
          <p className="mt-1 text-sm text-slate-500">
            {data ? `${data.total} car${data.total === 1 ? "" : "s"} found` : "Searching..."}
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ q });
          }}
          className="flex w-full gap-2 md:max-w-md"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="input pl-10" placeholder="Search brand, model, city..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <button className="btn btn-primary">Search</button>
        </form>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        {/* Desktop filters */}
        <aside className="hidden lg:block">
          <div className="card sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto p-5 scroll-thin">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold">
                <SlidersHorizontal className="h-4 w-4" /> Filters
              </h2>
              {active.length > 0 && (
                <button onClick={clearAll} className="text-xs font-semibold text-brand hover:underline">
                  Clear all
                </button>
              )}
            </div>
            {filterPanel}
          </div>
        </aside>

        <div>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <button className="btn btn-outline btn-sm lg:hidden" onClick={() => setShowFilters(true)}>
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filters {active.length > 0 && `(${active.length})`}
            </button>
            {active.map((k) => (
              <button key={k} onClick={() => update({ [k]: "" })} className="chip border border-gold-300 bg-white hover:border-red-300">
                {chipLabel(k, query[k])} <X className="h-3 w-3" />
              </button>
            ))}
            <select
              aria-label="Sort"
              className="input ml-auto w-auto py-2"
              value={query.sort || "newest"}
              onChange={(e) => update({ sort: e.target.value })}
            >
              {SORTS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          {!data ? (
            <Spinner />
          ) : data.cars.length === 0 ? (
            <EmptyState
              icon={CarFront}
              title="No cars match your filters"
              text="Try removing a filter or widening your price range."
              action={active.length > 0 && <button onClick={clearAll} className="btn btn-primary">Clear filters</button>}
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {data.cars.map((car) => (
                  <CarCard key={car.id} car={car} />
                ))}
              </div>
              <Pagination page={page} totalPages={data.totalPages} onChange={(p) => update({ page: String(p) })} />
            </>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {showFilters && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setShowFilters(false)} />
          <div className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-cream-50 shadow-lift">
            <div className="flex items-center justify-between border-b border-gold-300/60 p-4">
              <h2 className="font-bold">Filters</h2>
              <button className="btn-icon" onClick={() => setShowFilters(false)} aria-label="Close filters">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{filterPanel}</div>
            <div className="grid grid-cols-2 gap-2 border-t border-gold-300/60 p-4">
              <button className="btn btn-outline" onClick={clearAll}>Clear</button>
              <button className="btn btn-primary" onClick={() => setShowFilters(false)}>
                Show {data?.total ?? ""} cars
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const chipLabel = (k, v) => {
  if (k === "minPrice") return `From ৳${Number(v).toLocaleString("en-IN")}`;
  if (k === "maxPrice") return `Up to ৳${Number(v).toLocaleString("en-IN")}`;
  if (k === "minYear") return `From ${v}`;
  if (k === "maxYear") return `Until ${v}`;
  if (k === "featured") return "Featured";
  if (k === "q") return `"${v}"`;
  return v;
};

function Field({ label, children }) {
  return (
    <div>
      <p className="label">{label}</p>
      {children}
    </div>
  );
}

function Toggle({ on, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
        on ? "border-ink bg-ink text-white" : "border-gold-300 bg-white hover:border-ink"
      }`}
    >
      {children}
    </button>
  );
}

export default Cars;
