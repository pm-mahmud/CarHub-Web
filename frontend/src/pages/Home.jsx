import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Car,
  CarFront,
  CarTaxiFront,
  Bus,
  Truck,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Tags,
  Upload,
  HandCoins,
  Zap,
} from "lucide-react";
import { http } from "../api";
import CarCard from "../components/CarCard";
import { Spinner } from "../components/ui";

const BODY_ICONS = {
  Sedan: Car,
  SUV: CarFront,
  Hatchback: CarTaxiFront,
  Coupe: Zap,
  Wagon: Car,
  Convertible: Sparkles,
  Pickup: Truck,
  Microbus: Bus,
};

const PRICE_OPTIONS = [
  [2000000, "Under ৳ 20 Lakh"],
  [5000000, "Under ৳ 50 Lakh"],
  [10000000, "Under ৳ 1 Crore"],
  [20000000, "Under ৳ 2 Crore"],
];

function Home() {
  const navigate = useNavigate();
  const [meta, setMeta] = useState(null);
  const [featured, setFeatured] = useState(null);
  const [latest, setLatest] = useState(null);
  const [search, setSearch] = useState({ q: "", body_type: "", maxPrice: "" });

  useEffect(() => {
    http.get("/cars/meta").then((r) => setMeta(r.data)).catch(() => setMeta({}));
    http
      .get("/cars", { params: { featured: 1, limit: 8 } })
      .then((r) => setFeatured(r.data.cars))
      .catch(() => setFeatured([]));
    http
      .get("/cars", { params: { limit: 8, sort: "newest" } })
      .then((r) => setLatest(r.data.cars))
      .catch(() => setLatest([]));
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(
      Object.entries(search).filter(([, v]) => v !== ""),
    ).toString();
    navigate(`/cars${params ? `?${params}` : ""}`);
  };

  const stats = meta?.stats;
  const bodyCounts = Object.fromEntries((meta?.bodyTypes || []).map((b) => [b.name, b.count]));

  return (
    <>
      {/* ---------------- Hero ---------------- */}
      <section className="relative overflow-hidden">
        <div className="absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-cream-300/50 blur-3xl" />
        <div className="container-page relative grid items-center gap-10 pb-16 pt-10 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
          <div className="animate-fade-up">
            <span className="chip border border-gold-300 bg-white">
              <BadgeCheck className="h-3.5 w-3.5 text-brand" /> Trusted car marketplace in Bangladesh
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Find your next car,
              <br />
              <span className="relative text-brand">
                drive home happy.
                <svg
                  className="absolute -bottom-2 left-0 w-full text-gold-500"
                  viewBox="0 0 300 12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M2 9c60-6 160-8 296-3" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-slate-600">
              Browse new, reconditioned and used cars from trusted sellers. Compare specs, chat
              with the owner and buy with confidence — or list your own car in minutes.
            </p>

            {/* Search box */}
            <form
              onSubmit={submit}
              className="mt-8 grid gap-2 rounded-3xl border border-gold-300/70 bg-white p-2 shadow-lift sm:grid-cols-[1fr_1fr_auto]"
            >
              <label className="sr-only" htmlFor="hero-q">
                Search
              </label>
              <div className="relative border-b border-cream-200 sm:col-span-3">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="hero-q"
                  className="input border-0 py-3.5 pl-10 text-base focus:ring-0"
                  placeholder="Brand, model or city"
                  value={search.q}
                  onChange={(e) => setSearch({ ...search, q: e.target.value })}
                />
              </div>
              <select
                aria-label="Body type"
                className="input border-0 focus:ring-0"
                value={search.body_type}
                onChange={(e) => setSearch({ ...search, body_type: e.target.value })}
              >
                <option value="">Any body type</option>
                {(meta?.options?.body_type || Object.keys(BODY_ICONS)).map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
              <select
                aria-label="Budget"
                className="input border-0 focus:ring-0"
                value={search.maxPrice}
                onChange={(e) => setSearch({ ...search, maxPrice: e.target.value })}
              >
                <option value="">Any budget</option>
                {PRICE_OPTIONS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
              <button className="btn btn-primary btn-lg rounded-2xl">
                <Search className="h-4 w-4" /> Search
              </button>
            </form>

            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
              {[
                [stats?.available ?? "—", "Cars available"],
                [stats?.sold ?? "—", "Cars sold"],
                [stats?.users ?? "—", "Happy members"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">{l}</dt>
                  <dd className="text-2xl font-extrabold">{n}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative animate-fade-up [animation-delay:120ms]">
            <div className="overflow-hidden rounded-[2rem] border-8 border-white shadow-lift">
              <img
                src="/hero.webp"
                alt="Black sports sedan driving on a road"
                width={1800}
                height={1013}
                fetchPriority="high"
                className="aspect-[4/3] w-full object-cover lg:aspect-[5/4]"
              />
            </div>
            <div className="absolute -bottom-5 -left-3 hidden items-center gap-3 rounded-2xl border border-gold-300/70 bg-white p-3 pr-5 shadow-lift sm:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100">
                <ShieldCheck className="h-5 w-5 text-emerald-700" />
              </span>
              <div>
                <p className="text-sm font-bold">Verified sellers</p>
                <p className="text-xs text-slate-500">Every listing reviewed</p>
              </div>
            </div>
            <div className="absolute -right-3 top-6 hidden items-center gap-3 rounded-2xl border border-gold-300/70 bg-white p-3 pr-5 shadow-lift sm:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft">
                <MessageCircle className="h-5 w-5 text-brand" />
              </span>
              <div>
                <p className="text-sm font-bold">Chat with owners</p>
                <p className="text-xs text-slate-500">No middleman</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Body types ---------------- */}
      <section className="container-page py-10">
        <SectionHead eyebrow="Explore" title="Browse by body type" link="/cars" />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {(meta?.options?.body_type || Object.keys(BODY_ICONS)).map((type) => {
            const Icon = BODY_ICONS[type] || Car;
            return (
              <Link
                key={type}
                to={`/cars?body_type=${type}`}
                className="card group flex flex-col items-center gap-2 px-3 py-5 text-center transition hover:-translate-y-1 hover:border-brand hover:shadow-lift"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cream-200 transition group-hover:bg-brand group-hover:text-white">
                  <Icon className="h-6 w-6" />
                </span>
                <span className="text-sm font-bold">{type}</span>
                <span className="text-xs text-slate-500">{bodyCounts[type] || 0} cars</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ---------------- Featured ---------------- */}
      <section className="container-page py-10">
        <SectionHead
          eyebrow="Hand-picked"
          title="Featured cars"
          link="/cars?featured=1"
        />
        <CarGrid cars={featured} empty="No featured cars yet." />
      </section>

      {/* ---------------- Brands ---------------- */}
      {meta?.brands?.length > 0 && (
        <section className="container-page py-10">
          <SectionHead eyebrow="Popular" title="Shop by brand" />
          <div className="mt-6 flex flex-wrap gap-3">
            {meta.brands.map((b) => (
              <Link
                key={b.name}
                to={`/cars?brand=${encodeURIComponent(b.name)}`}
                className="flex items-center gap-2 rounded-full border border-gold-300 bg-white px-5 py-2.5 text-sm font-semibold shadow-sm transition hover:border-ink hover:shadow-soft"
              >
                {b.name}
                <span className="rounded-full bg-cream-200 px-2 py-0.5 text-xs text-slate-600">
                  {b.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ---------------- Latest ---------------- */}
      <section className="container-page py-10">
        <SectionHead eyebrow="Just listed" title="Latest arrivals" link="/cars?sort=newest" />
        <CarGrid cars={latest} empty="No cars listed yet." />
      </section>

      {/* ---------------- Why CarHub ---------------- */}
      <section className="container-page py-14">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Why CarHub</p>
          <h2 className="section-title mt-2">Buying a car should feel this easy</h2>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [ShieldCheck, "Verified listings", "Admins review cars and sellers to keep the marketplace clean."],
            [MessageCircle, "Direct chat", "Ask the owner anything before you buy — right inside CarHub."],
            [Tags, "Fair prices", "Compare similar cars by year, mileage and price in one place."],
            [HandCoins, "Sell for free", "Post your car with up to 8 photos. No listing fee, ever."],
          ].map(([Icon, title, text]) => (
            <div key={title} className="card p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-cream-100">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-lg font-bold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section className="container-page py-10">
        <div className="grid gap-6 lg:grid-cols-2">
          <Steps
            title="Buying a car"
            color="bg-brand"
            steps={[
              [Search, "Search & filter", "Pick brand, body type, budget and more."],
              [MessageCircle, "Talk to the seller", "Chat, ask for documents, plan a test drive."],
              [BadgeCheck, "Buy with one click", "Confirm the purchase and it's yours."],
            ]}
            cta={["Browse cars", "/cars"]}
          />
          <Steps
            title="Selling a car"
            color="bg-gold-500"
            steps={[
              [Upload, "Add photos & details", "Up to 8 photos, specs and a fair price."],
              [MessageCircle, "Answer buyers", "Reply to interested buyers from your inbox."],
              [HandCoins, "Get paid", "Close the deal and mark your car as sold."],
            ]}
            cta={["Sell your car", "/sell"]}
          />
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="container-page pt-10">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink px-8 py-12 text-center sm:px-16 sm:text-left">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand/30 blur-3xl" />
          <div className="absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-gold-500/20 blur-3xl" />
          <div className="relative flex flex-col items-center justify-between gap-6 sm:flex-row">
            <div>
              <h2 className="text-3xl font-extrabold text-white">Have a car to sell?</h2>
              <p className="mt-2 max-w-lg text-slate-300">
                Reach serious buyers across Bangladesh. Listing takes less than 5 minutes.
              </p>
            </div>
            <Link to="/sell" className="btn btn-lg bg-cream-100 text-ink hover:bg-white">
              List your car <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHead({ eyebrow, title, link }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="section-title mt-1">{title}</h2>
      </div>
      {link && (
        <Link to={link} className="btn btn-ghost hidden sm:inline-flex">
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

function CarGrid({ cars, empty }) {
  if (!cars) return <Spinner />;
  if (cars.length === 0) return <p className="mt-6 text-slate-500">{empty}</p>;
  return (
    <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {cars.map((car) => (
        <CarCard key={car.id} car={car} />
      ))}
    </div>
  );
}

function Steps({ title, color, steps, cta }) {
  return (
    <div className="card p-7">
      <h3 className="text-xl font-extrabold">{title}</h3>
      <ol className="mt-6 space-y-5">
        {steps.map(([Icon, t, d], i) => (
          <li key={t} className="flex gap-4">
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white ${color}`}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-bold">
                <span className="text-slate-400">0{i + 1}.</span> {t}
              </p>
              <p className="text-sm text-slate-600">{d}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link to={cta[1]} className="btn btn-outline mt-7">
        {cta[0]} <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

export default Home;
