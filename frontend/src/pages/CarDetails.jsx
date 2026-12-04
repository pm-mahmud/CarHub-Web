import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Car,
  ChevronLeft,
  ChevronRight,
  Fuel,
  Gauge,
  MapPin,
  MessageCircle,
  Palette,
  Pencil,
  Settings2,
  Share2,
  ShoppingCart,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import toast from "react-hot-toast";
import { http, imageUrl, errorMessage } from "../api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { formatDate, formatKm, formatPrice, shortPrice } from "../lib/format";
import CarCard from "../components/CarCard";
import { Avatar, Badge, EmptyState, Spinner } from "../components/ui";

function CarDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [car, setCar] = useState(null);
  const [error, setError] = useState("");
  const [active, setActive] = useState(0);
  const [adding, setAdding] = useState(false);
  const cart = useCart();
  const [similar, setSimilar] = useState([]);

  useEffect(() => {
    setCar(null);
    setError("");
    setActive(0);
    http
      .get(`/cars/${id}`)
      .then((res) => {
        setCar(res.data);
        return http.get("/cars", {
          params: { body_type: res.data.body_type || undefined, exclude: res.data.id, limit: 4 },
        });
      })
      .then((res) => setSimilar(res.data.cars))
      .catch((err) => setError(errorMessage(err, "Failed to load car")));
  }, [id]);

  if (error)
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={Car}
          title="Car not found"
          text={error}
          action={<Link to="/cars" className="btn btn-primary">Browse cars</Link>}
        />
      </div>
    );
  if (!car) return <Spinner className="min-h-[60vh]" />;

  const isOwner = user?.id === car.user_id;
  const images = car.images;
  const go = (d) => setActive((a) => (a + d + images.length) % images.length);

  const loginFirst = () =>
    navigate("/login", { state: { from: { pathname: `/cars/${car.id}` } } });

  // "Buy now" — shudhu ei gari ta niye checkout e jay.
  const buy = () => (user ? navigate(`/checkout?car=${car.id}`) : loginFirst());

  const inCart = cart.inCart(car.id);
  const addToCart = async () => {
    if (!user) return loginFirst();
    setAdding(true);
    await cart.add(car.id);
    setAdding(false);
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const specs = [
    [Calendar, "Model year", car.year],
    [Gauge, "Mileage", formatKm(car.mileage)],
    [Fuel, "Fuel", car.fuel_type],
    [Settings2, "Transmission", car.transmission],
    [Car, "Body type", car.body_type],
    [Sparkles, "Condition", car.car_condition],
    [Palette, "Color", car.color],
    [MapPin, "Location", car.location],
  ].filter(([, , v]) => v !== null && v !== undefined && v !== "" && v !== "—");

  return (
    <div className="container-page py-8 pb-28 lg:pb-8">
      <div className="mb-5 flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="btn btn-ghost -ml-3">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <button onClick={share} className="btn btn-ghost">
          <Share2 className="h-4 w-4" /> Share
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        {/* ---------- Gallery + info ---------- */}
        <div className="min-w-0">
          <div className="relative overflow-hidden rounded-3xl bg-cream-200 shadow-soft">
            <img
              src={imageUrl(images[active]?.filename || car.image)}
              alt={`${car.name} — photo ${active + 1}`}
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="absolute left-4 top-4 flex gap-2">
              {car.featured ? (
                <Badge tone="Featured">
                  <Star className="h-3 w-3 fill-current" /> Featured
                </Badge>
              ) : null}
              {car.sold ? <Badge>Sold</Badge> : <Badge>Available</Badge>}
            </div>
            {images.length > 1 && (
              <>
                <button onClick={() => go(-1)} aria-label="Previous photo"
                  className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-soft hover:bg-white">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button onClick={() => go(1)} aria-label="Next photo"
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-soft hover:bg-white">
                  <ChevronRight className="h-5 w-5" />
                </button>
                <span className="absolute bottom-3 right-3 rounded-full bg-ink/70 px-3 py-1 text-xs font-semibold text-white">
                  {active + 1} / {images.length}
                </span>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="scroll-thin mt-3 flex gap-2 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button key={img.id ?? idx} onClick={() => setActive(idx)} aria-label={`Show photo ${idx + 1}`}
                  className={`shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    idx === active ? "border-brand" : "border-transparent opacity-70 hover:opacity-100"
                  }`}>
                  <img src={imageUrl(img.filename)} alt="" loading="lazy" className="h-16 w-24 object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="card mt-6 p-6">
            <h2 className="text-lg font-bold">Specifications</h2>
            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {specs.map(([Icon, label, value]) => (
                <div key={label} className="rounded-2xl bg-cream-50 p-3.5">
                  <Icon className="h-5 w-5 text-gold-600" />
                  <dt className="mt-2 text-xs text-slate-500">{label}</dt>
                  <dd className="text-sm font-bold">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="card mt-6 p-6">
            <h2 className="text-lg font-bold">Description</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-700">{car.description}</p>
          </div>
        </div>

        {/* ---------- Price + seller (sticky) ---------- */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-slate-400">
              {car.brand} {car.model && `· ${car.model}`}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold leading-tight">{car.name}</h1>
            <p className="mt-4 text-3xl font-extrabold text-brand">{formatPrice(car.price)}</p>
            <p className="text-sm text-slate-500">{shortPrice(car.price)} · Listed {formatDate(car.created_at)}</p>

            <div className="mt-6 space-y-2.5">
              {car.sold ? (
                <div className="rounded-2xl bg-red-50 p-4 text-center text-sm font-semibold text-red-700">
                  This car has been sold.
                </div>
              ) : isOwner ? (
                <>
                  <div className="rounded-2xl bg-cream-200 p-3 text-center text-sm">This is your listing.</div>
                  <Link to={`/account/cars/${car.id}/edit`} className="btn btn-dark w-full">
                    <Pencil className="h-4 w-4" /> Edit listing
                  </Link>
                </>
              ) : (
                <>
                  <button onClick={buy} className="btn btn-primary btn-lg w-full">
                    Buy now
                  </button>
                  {inCart ? (
                    <Link to="/cart" className="btn btn-dark w-full">
                      <ShoppingCart className="h-4 w-4" /> In your cart — view cart
                    </Link>
                  ) : (
                    <button onClick={addToCart} disabled={adding} className="btn btn-dark w-full">
                      <ShoppingCart className="h-4 w-4" /> {adding ? "Adding..." : "Add to cart"}
                    </button>
                  )}
                </>
              )}
              {!isOwner &&
                (user ? (
                  <Link to={`/messages?car=${car.id}`} className="btn btn-outline w-full">
                    <MessageCircle className="h-4 w-4" /> Message seller
                  </Link>
                ) : (
                  <Link to="/login" state={{ from: { pathname: `/cars/${car.id}` } }} className="btn btn-outline w-full">
                    Log in to contact seller
                  </Link>
                ))}
              {isAdmin && (
                <Link to={`/admin/cars/${car.id}/edit`} className="btn btn-ghost w-full">
                  Manage in admin panel
                </Link>
              )}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Seller</h2>
            <div className="mt-3 flex items-center gap-3">
              <Avatar name={car.username} size="h-12 w-12" />
              <div>
                <p className="flex items-center gap-1 font-bold">
                  {car.username} <BadgeCheck className="h-4 w-4 text-brand" />
                </p>
                <p className="text-xs text-slate-500">Member since {formatDate(car.seller_since)}</p>
              </div>
            </div>
            {car.location && (
              <p className="mt-4 flex items-center gap-2 text-sm text-slate-600">
                <MapPin className="h-4 w-4 text-gold-600" /> {car.location}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
            <p className="flex items-center gap-2 font-bold">
              <ShieldCheck className="h-4 w-4" /> Safety tips
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-emerald-800">
              <li>Inspect the car and papers in person.</li>
              <li>Meet in a safe public place.</li>
              <li>Never pay in advance before seeing the car.</li>
            </ul>
          </div>
        </aside>
      </div>

      {/* Mobile: niche sticky dam + Buy button */}
      {!isOwner && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-gold-300/70 bg-white/95 px-4 py-3 shadow-lift backdrop-blur lg:hidden">
          <div className="min-w-0">
            <p className="truncate text-xs text-slate-500">{car.name}</p>
            <p className="text-lg font-extrabold text-brand">{shortPrice(car.price)}</p>
          </div>
          {car.sold ? (
            <span className="badge bg-red-100 text-red-700">Sold</span>
          ) : (
            <div className="flex gap-2">
              {!inCart && (
                <button onClick={addToCart} disabled={adding} className="btn-icon border border-gold-300" aria-label="Add to cart">
                  <ShoppingCart className="h-4 w-4" />
                </button>
              )}
              <button onClick={buy} className="btn btn-primary">
                Buy now
              </button>
            </div>
          )}
        </div>
      )}

      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="section-title">Similar cars</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((c) => (
              <CarCard key={c.id} car={c} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default CarDetails;
