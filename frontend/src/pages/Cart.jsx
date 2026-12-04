import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, ShieldCheck, ShoppingCart, Trash2 } from "lucide-react";
import { imageUrl } from "../api";
import { useCart } from "../context/CartContext";
import { formatPrice, shortPrice } from "../lib/format";
import { EmptyState, Spinner } from "../components/ui";

function Cart() {
  const { items, total, loading, remove } = useCart();
  const available = items.filter((i) => i.available);
  const unavailable = items.filter((i) => !i.available);

  if (loading && items.length === 0) return <Spinner className="min-h-[50vh]" />;

  return (
    <div className="container-page py-8">
      <p className="eyebrow">Shopping cart</p>
      <h1 className="section-title mt-1">Your cart</h1>

      {items.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={ShoppingCart} title="Your cart is empty"
            text="Browse cars and tap “Add to cart” to save the ones you like."
            action={<Link to="/cars" className="btn btn-primary">Browse cars</Link>} />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            {unavailable.length > 0 && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{unavailable.length} car(s) in your cart are no longer available and won't be included in checkout.</p>
              </div>
            )}
            {items.map((car) => (
              <article key={car.id} className={`card flex gap-4 p-3 sm:p-4 ${car.available ? "" : "opacity-60"}`}>
                <Link to={`/cars/${car.id}`} className="shrink-0">
                  <img src={imageUrl(car.image)} alt={car.name} className="h-24 w-32 rounded-xl object-cover sm:h-28 sm:w-40" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {[car.brand, car.year, car.body_type].filter(Boolean).join(" · ")}
                  </p>
                  <Link to={`/cars/${car.id}`} className="truncate font-bold hover:text-brand">{car.name}</Link>
                  <p className="text-xs text-slate-500">Seller: {car.username} {car.location && `· ${car.location}`}</p>
                  {!car.available && (
                    <span className="mt-1 w-fit rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                      {car.sold ? "Sold — no longer available" : "Your own listing"}
                    </span>
                  )}
                  <div className="mt-auto flex items-end justify-between pt-2">
                    <p className="text-lg font-extrabold">{shortPrice(car.price)}</p>
                    <button onClick={() => remove(car.id)} className="btn btn-sm text-red-600 hover:bg-red-50">
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <aside className="card h-fit p-6 lg:sticky lg:top-24">
            <h2 className="text-lg font-bold">Order summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              {available.map((c) => (
                <div key={c.id} className="flex justify-between gap-3">
                  <dt className="truncate text-slate-600">{c.name}</dt>
                  <dd className="shrink-0 font-medium">{formatPrice(c.price)}</dd>
                </div>
              ))}
              <div className="flex justify-between border-t border-cream-200 pt-3 text-base">
                <dt className="font-bold">Total</dt>
                <dd className="font-extrabold text-brand">{formatPrice(total)}</dd>
              </div>
            </dl>
            {available.length > 0 ? (
              <Link to="/checkout" className="btn btn-primary btn-lg mt-6 w-full">
                Checkout <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <button disabled className="btn btn-primary btn-lg mt-6 w-full">Nothing to checkout</button>
            )}
            <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> Demo payments — no real money is charged.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}

export default Cart;
