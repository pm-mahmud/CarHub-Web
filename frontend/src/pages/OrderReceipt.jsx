import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Printer, RotateCcw, XCircle } from "lucide-react";
import { http, imageUrl, errorMessage } from "../api";
import { formatPrice } from "../lib/format";
import { EmptyState, Spinner } from "../components/ui";

const METHOD_LABEL = {
  credit_card: "Credit card",
  debit_card: "Debit card",
  bank_transfer: "Bank transfer",
  card: "Card", // purono order
};

// Payment er por receipt — paid ba failed duitai dekhay.
function OrderReceipt() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    http
      .get(`/orders/${id}`)
      .then((r) => setOrder(r.data))
      .catch((err) => setError(errorMessage(err, "Order not found")));
  }, [id]);

  if (error)
    return (
      <div className="container-page py-16">
        <EmptyState icon={XCircle} title="Order not found" text={error}
          action={<Link to="/account?tab=orders" className="btn btn-primary">My orders</Link>} />
      </div>
    );
  if (!order) return <Spinner className="min-h-[60vh]" />;

  const paid = order.status === "paid";
  const when = new Date(order.created_at).toLocaleString();

  return (
    <div className="container-page max-w-3xl py-10">
      <div className="card overflow-hidden print:shadow-none">
        <div className={`px-8 py-10 text-center ${paid ? "bg-emerald-50" : "bg-red-50"}`}>
          {paid ? (
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
          ) : (
            <XCircle className="mx-auto h-14 w-14 text-red-600" />
          )}
          <h1 className="mt-3 text-2xl font-extrabold">{paid ? "Payment successful" : "Payment failed"}</h1>
          <p className="mt-1 text-slate-600">
            {paid
              ? "The car(s) are now yours. Message the seller to arrange papers and handover."
              : order.failure_reason || "Your payment could not be completed."}
          </p>
          <p className="mt-4 text-3xl font-extrabold">{formatPrice(order.total)}</p>
        </div>

        <div className="space-y-6 p-8">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <Row label="Order number">#{String(order.id).padStart(6, "0")}</Row>
            <Row label="Date">{when}</Row>
            <Row label="Payment method">{METHOD_LABEL[order.payment_method] || order.payment_method} (demo) · {order.payment_ref}</Row>
            <Row label="Transaction ID">
              <span className="font-mono">{order.transaction_id || "—"}</span>
            </Row>
            <Row label="Billed to">{order.username} · {order.email}</Row>
            <Row label="Status">
              <span className={`badge ${paid ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                {paid ? "Paid" : "Failed"}
              </span>
            </Row>
          </dl>

          <div>
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-slate-400">Items</h2>
            <ul className="divide-y divide-cream-200 rounded-2xl border border-cream-200">
              {order.items.map((it, i) => (
                <li key={i} className="flex items-center gap-3 p-3">
                  <img src={imageUrl(it.car_image)} alt="" className="h-12 w-16 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    {it.car_id ? (
                      <Link to={`/cars/${it.car_id}`} className="truncate font-semibold hover:text-brand">{it.car_name}</Link>
                    ) : (
                      <p className="truncate font-semibold">{it.car_name}</p>
                    )}
                    <p className="text-xs text-slate-500">Seller: {it.seller || "—"}</p>
                  </div>
                  <p className="font-bold">{formatPrice(it.price)}</p>
                </li>
              ))}
            </ul>
          </div>

          <p className="rounded-xl bg-cream-100 p-3 text-center text-xs text-slate-500">
            This is a demo transaction — no real money was charged.
          </p>

          <div className="flex flex-wrap justify-center gap-3 print:hidden">
            {paid ? (
              <>
                <button onClick={() => window.print()} className="btn btn-outline">
                  <Printer className="h-4 w-4" /> Print receipt
                </button>
                <Link to="/account?tab=orders" className="btn btn-dark">My orders</Link>
              </>
            ) : (
              <>
                <Link
                  to={order.items.length === 1 && order.items[0].car_id ? `/checkout?car=${order.items[0].car_id}` : "/cart"}
                  className="btn btn-primary"
                >
                  <RotateCcw className="h-4 w-4" /> Try again
                </Link>
                <Link to="/cars" className="btn btn-outline">Browse cars</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-semibold">{children}</dd>
    </div>
  );
}

export default OrderReceipt;
