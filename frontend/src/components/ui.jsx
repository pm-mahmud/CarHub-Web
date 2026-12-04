import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

export function Spinner({ className = "", label = "Loading..." }) {
  return (
    <div className={`flex items-center justify-center gap-2 py-16 text-slate-500 ${className}`}>
      <Loader2 className="h-6 w-6 animate-spin text-brand" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-cream-200">
          <Icon className="h-7 w-7 text-gold-600" />
        </div>
      )}
      <h3 className="text-lg font-bold">{title}</h3>
      {text && <p className="mt-1 max-w-md text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  // Chhoto window: 1 … 4 5 6 … 12
  const pages = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button
        className="btn-icon disabled:opacity-40"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-slate-400">
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={`h-9 min-w-9 rounded-full px-3 text-sm font-semibold transition ${
              p === page ? "bg-ink text-white" : "hover:bg-cream-200"
            }`}
          >
            {p}
          </button>
        ),
      )}
      <button
        className="btn-icon disabled:opacity-40"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        aria-label="Next page"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

const STATUS_STYLES = {
  Sold: "bg-red-100 text-red-700",
  Available: "bg-emerald-100 text-emerald-700",
  Featured: "bg-gold-500 text-white",
  New: "bg-brand-soft text-brand-dark",
  Reconditioned: "bg-violet-100 text-violet-700",
  Used: "bg-slate-100 text-slate-700",
  Admin: "bg-ink text-white",
  User: "bg-slate-100 text-slate-700",
};

export function Badge({ children, tone }) {
  return (
    <span className={`badge ${STATUS_STYLES[tone || children] || "bg-slate-100 text-slate-700"}`}>
      {children}
    </span>
  );
}

export function Avatar({ name, size = "h-9 w-9 text-sm" }) {
  const text = (name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-ink font-bold text-cream-100 ${size}`}
    >
      {text}
    </span>
  );
}
