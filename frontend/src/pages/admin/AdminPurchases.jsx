import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Receipt } from "lucide-react";
import toast from "react-hot-toast";
import { http, imageUrl, errorMessage } from "../../api";
import { formatDate, formatPrice, shortPrice } from "../../lib/format";
import { EmptyState, Spinner } from "../../components/ui";
import { PageHeader } from "./AdminLayout";

function AdminPurchases() {
  const [rows, setRows] = useState(null);

  useEffect(() => {
    http
      .get("/admin/purchases")
      .then((r) => setRows(r.data))
      .catch((err) => toast.error(errorMessage(err, "Failed to load sales")));
  }, []);

  const total = rows?.reduce((s, r) => s + Number(r.price), 0) ?? 0;

  return (
    <>
      <PageHeader
        title="Sales"
        subtitle={rows ? `${rows.length} sale(s) · ${formatPrice(total)} total` : "Loading..."}
      />
      {!rows ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <EmptyState icon={Receipt} title="No sales yet" text="When a user buys a car it will appear here." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-cream-200 text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Car</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3">Seller</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-cream-50">
                  <td className="px-4 py-3">
                    <Link to={`/admin/cars/${r.car_id}/edit`} className="flex items-center gap-3 hover:text-brand">
                      <img src={imageUrl(r.image)} alt="" className="h-10 w-14 rounded-lg object-cover" />
                      <span className="font-semibold">{r.car_name}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{r.buyer}</p>
                    <p className="text-xs text-slate-500">{r.buyer_email}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{r.seller}</td>
                  <td className="px-4 py-3">
                    {r.payment_ref ? (
                      <>
                        <p className="font-medium">{r.payment_ref}</p>
                        <p className="font-mono text-[11px] text-slate-500">{r.transaction_id}</p>
                      </>
                    ) : (
                      <span className="text-xs text-slate-400">Direct buy (no payment)</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(r.purchased_at)}</td>
                  <td className="px-4 py-3 text-right font-bold">{shortPrice(r.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default AdminPurchases;
