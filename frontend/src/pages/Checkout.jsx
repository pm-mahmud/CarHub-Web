import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CreditCard, Info, Landmark, Lock, ShieldCheck, WalletCards } from "lucide-react";
import toast from "react-hot-toast";
import { http, imageUrl, errorMessage } from "../api";
import { useCart } from "../context/CartContext";
import { formatPrice } from "../lib/format";
import { Spinner } from "../components/ui";

// Shob upay bank-bhittik. bKash/Nagad nei.
const METHODS = [
  { id: "credit_card", label: "Credit card", icon: CreditCard, hint: "Visa, Mastercard, Amex" },
  { id: "debit_card", label: "Debit card", icon: WalletCards, hint: "Bank debit card" },
  { id: "bank_transfer", label: "Bank transfer", icon: Landmark, hint: "From your bank account" },
];

// Backend er BANKS list er sathe mil thakte hobe (lib/demoPayment.js).
const BANKS = [
  "Dutch-Bangla Bank",
  "BRAC Bank",
  "The City Bank",
  "Eastern Bank",
  "Islami Bank Bangladesh",
  "Sonali Bank",
  "Prime Bank",
  "Mutual Trust Bank",
];

// Card number e 4 digit por por space.
const fmtCard = (v) => v.replace(/\D/g, "").slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
const fmtExpiry = (v) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

// ⚠️ Demo checkout — kono asol taka kate na.
function Checkout() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const singleId = Number(params.get("car")) || null;
  const cart = useCart();

  const [single, setSingle] = useState(null);
  const [method, setMethod] = useState("credit_card");
  const [card, setCard] = useState({ cardName: "", cardNumber: "", expiry: "", cvc: "" });
  const [bank, setBank] = useState({ bank: "", accountName: "", accountNumber: "" });
  const [stage, setStage] = useState("form"); // form | processing
  const [confirming, setConfirming] = useState(false); // bank transfer er demo Approve/Decline dhap

  // "Buy now" theke ashle shudhu oi gari, na hole cart er available gari gula.
  useEffect(() => {
    if (!singleId) return;
    http
      .get(`/cars/${singleId}`)
      .then((r) => setSingle(r.data))
      .catch((err) => {
        toast.error(errorMessage(err, "Car not found"));
        navigate("/cars", { replace: true });
      });
  }, [singleId, navigate]);

  const items = useMemo(
    () => (singleId ? (single ? [single] : []) : cart.items.filter((i) => i.available)),
    [singleId, single, cart.items],
  );
  const total = items.reduce((s, i) => s + Number(i.price), 0);
  const loading = singleId ? !single : cart.loading && cart.items.length === 0;

  if (loading) return <Spinner className="min-h-[60vh]" />;
  if (singleId && single?.sold) {
    return (
      <div className="container-page py-16 text-center">
        <p className="text-lg font-bold">This car has already been sold.</p>
        <Link to="/cars" className="btn btn-primary mt-4">Browse cars</Link>
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="container-page py-16 text-center">
        <p className="text-lg font-bold">Nothing to pay for.</p>
        <Link to="/cars" className="btn btn-primary mt-4">Browse cars</Link>
      </div>
    );
  }

  const isCard = method !== "bank_transfer";

  // Card hole shathe shathe payment. Bank transfer hole age demo confirmation dhap —
  // asol bank o nijer page e confirm koray, website e internet banking password chay na.
  const pay = (e) => {
    e.preventDefault();
    if (isCard) return submit(card);
    const acc = bank.accountNumber.replace(/\D/g, "");
    if (acc.length < 10 || acc.length > 17) return toast.error("Account number must be 10–17 digits");
    setConfirming(true);
  };

  const submit = async (payment) => {
    setConfirming(false);
    setStage("processing");
    const started = Date.now();
    let res;
    try {
      res = await http.post("/orders/checkout", {
        carIds: singleId ? [singleId] : undefined,
        method,
        payment,
      });
    } catch (err) {
      res = err.response;
      if (!res) {
        setStage("form");
        return toast.error(errorMessage(err, "Payment failed"));
      }
    }
    // Asol gateway er moto ektu shomoy nei, jate "processing" dekha jay.
    await new Promise((r) => setTimeout(r, Math.max(0, 1600 - (Date.now() - started))));

    if (res.status === 201) {
      await cart.refresh();
      toast.success("Payment successful 🎉");
      navigate(`/orders/${res.data.orderId}`, { replace: true });
    } else if (res.status === 402) {
      toast.error(res.data.message);
      navigate(`/orders/${res.data.orderId}`);
    } else {
      setStage("form");
      toast.error(res.data?.message || "Payment failed");
      cart.refresh();
    }
  };

  const setC = (k, f = (v) => v) => (e) => setCard({ ...card, [k]: f(e.target.value) });
  const setB = (k, f = (v) => v) => (e) => setBank({ ...bank, [k]: f(e.target.value) });
  const kind = method === "credit_card" ? "credit" : "debit";

  return (
    <div className="container-page py-8">
      <Link to={singleId ? `/cars/${singleId}` : "/cart"} className="btn btn-ghost -ml-3 mb-4">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>
      <p className="eyebrow">Checkout</p>
      <h1 className="section-title mt-1">Complete your purchase</h1>

      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <b>This is a demo payment system — no real money is charged and no bank is contacted.</b>{" "}
          Use test card <code className="font-mono">4242 4242 4242 4242</code> (any future expiry, any CVC) to succeed;{" "}
          <code className="font-mono">4000 0000 0000 0002</code> is declined and{" "}
          <code className="font-mono">4000 0000 0000 9995</code> has insufficient funds. Do not enter a real card.
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <form onSubmit={pay} className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold">Payment method</h2>
            <span className="badge bg-amber-100 text-amber-800">Demo</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {METHODS.map(({ id, label, icon: Icon, hint }) => (
              <button key={id} type="button" onClick={() => setMethod(id)} aria-pressed={method === id}
                className={`rounded-2xl border-2 p-3 text-left transition ${
                  method === id ? "border-brand bg-brand-soft/40" : "border-gold-300/70 hover:border-ink"
                }`}>
                <Icon className="h-5 w-5 text-brand" />
                <p className="mt-2 text-sm font-bold">{label}</p>
                <p className="hidden text-xs text-slate-500 sm:block">{hint}</p>
              </button>
            ))}
          </div>

          <fieldset disabled={stage === "processing"} className="mt-6 space-y-4">
            {isCard ? (
              <>
                <label className="block">
                  <span className="label">Name on {kind} card</span>
                  <input className="input" required autoComplete="cc-name" placeholder="As printed on the card"
                    value={card.cardName} onChange={setC("cardName")} />
                </label>
                <label className="block">
                  <span className="label">Card number</span>
                  <input className="input font-mono tracking-wider" required inputMode="numeric" autoComplete="cc-number"
                    placeholder="4242 4242 4242 4242" value={card.cardNumber} onChange={setC("cardNumber", fmtCard)} />
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <label className="block">
                    <span className="label">Expiry</span>
                    <input className="input font-mono" required inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY"
                      value={card.expiry} onChange={setC("expiry", fmtExpiry)} />
                  </label>
                  <label className="block">
                    <span className="label">CVC</span>
                    <input className="input font-mono" required inputMode="numeric" autoComplete="cc-csc" placeholder="123"
                      maxLength={4} value={card.cvc} onChange={setC("cvc", (v) => v.replace(/\D/g, ""))} />
                  </label>
                </div>
              </>
            ) : (
              <>
                <label className="block">
                  <span className="label">Bank</span>
                  <select className="input" required value={bank.bank} onChange={setB("bank")}>
                    <option value="">Choose your bank</option>
                    {BANKS.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="label">Account holder name</span>
                  <input className="input" required placeholder="As on your bank account"
                    value={bank.accountName} onChange={setB("accountName")} />
                </label>
                <label className="block">
                  <span className="label">Account number</span>
                  <input className="input font-mono tracking-wider" required inputMode="numeric" placeholder="10–17 digits"
                    maxLength={17} value={bank.accountNumber} onChange={setB("accountNumber", (v) => v.replace(/\D/g, ""))} />
                </label>
                <p className="flex items-start gap-2 rounded-xl bg-cream-100 p-3 text-xs text-slate-600">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  You'll confirm the transfer in the next step. CarHub never asks for your internet banking
                  password or PIN.
                </p>
              </>
            )}
          </fieldset>

          <button disabled={stage === "processing"} className="btn btn-primary btn-lg mt-6 w-full">
            {stage === "processing" ? (
              <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Processing payment...</>
            ) : (
              <><Lock className="h-4 w-4" /> Pay {formatPrice(total)} (demo)</>
            )}
          </button>
          <p className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" /> Card and account numbers are never stored — only the last 4 digits.
          </p>
        </form>

        <aside className="card h-fit p-6 lg:sticky lg:top-24">
          <h2 className="font-bold">Order summary</h2>
          <ul className="mt-4 divide-y divide-cream-200">
            {items.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-3">
                <img src={imageUrl(c.image)} alt="" className="h-12 w-16 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{c.name}</p>
                  <p className="text-xs text-slate-500">Seller: {c.username}</p>
                </div>
                <p className="text-sm font-bold">{formatPrice(c.price)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex justify-between border-t border-cream-200 pt-4">
            <span className="font-bold">Total</span>
            <span className="text-lg font-extrabold text-brand">{formatPrice(total)}</span>
          </div>
        </aside>
      </div>

      {/* Demo bank confirmation — kono asol bank er logo/rong nokol kora hoy nai */}
      {confirming && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/60 p-4" role="dialog" aria-modal="true" aria-labelledby="bank-title">
          <div className="w-full max-w-sm animate-fade-up rounded-3xl bg-white p-6 text-center shadow-lift">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-ink text-cream-100">
              <Landmark className="h-7 w-7" />
            </span>
            <p className="mt-4 text-xs font-bold uppercase tracking-widest text-amber-600">Demo bank — not a real bank</p>
            <h2 id="bank-title" className="mt-1 text-xl font-extrabold">Confirm transfer</h2>
            <dl className="mt-5 space-y-2 rounded-2xl bg-cream-50 p-4 text-left text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Pay to</dt>
                <dd className="font-semibold">CarHub</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">From</dt>
                <dd className="text-right font-semibold">{bank.bank}<br /><span className="font-mono">•••• {bank.accountNumber.slice(-4)}</span></dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-cream-200 pt-2">
                <dt className="text-slate-500">Amount</dt>
                <dd className="font-extrabold text-brand">{formatPrice(total)}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-slate-500">
              In a real transfer, your bank's own page or app would ask you to log in and confirm.
              This demo only simulates your answer.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button onClick={() => submit({ ...bank, approved: false })} className="btn btn-outline">
                Decline
              </button>
              <button onClick={() => submit({ ...bank, approved: true })} className="btn btn-primary">
                Approve
              </button>
            </div>
            <button onClick={() => setConfirming(false)} className="mt-3 text-sm text-slate-500 hover:text-ink">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Checkout;
