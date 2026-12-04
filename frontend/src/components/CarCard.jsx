import { Link } from "react-router-dom";
import { Calendar, Fuel, Gauge, MapPin, Settings2, Star } from "lucide-react";
import { imageUrl } from "../api";
import { formatKm, shortPrice } from "../lib/format";
import { Badge } from "./ui";

// Listing er ekta gari. footer diye niche extra button (edit/delete) bosano jay.
function CarCard({ car, footer }) {
  const specs = [
    car.year && { icon: Calendar, text: car.year },
    car.mileage !== null && car.mileage !== undefined && { icon: Gauge, text: formatKm(car.mileage) },
    car.fuel_type && { icon: Fuel, text: car.fuel_type },
    car.transmission && { icon: Settings2, text: car.transmission },
  ].filter(Boolean);

  return (
    <article className="group card flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link to={`/cars/${car.id}`} className="relative block aspect-[4/3] overflow-hidden bg-cream-200">
        <img
          src={imageUrl(car.image)}
          alt={car.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex gap-1.5">
          {car.featured ? (
            <Badge tone="Featured">
              <Star className="h-3 w-3 fill-current" /> Featured
            </Badge>
          ) : null}
          {car.sold ? <Badge>Sold</Badge> : null}
        </div>
        {car.car_condition && (
          <div className="absolute right-3 top-3">
            <Badge>{car.car_condition}</Badge>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {car.brand || "Car"} {car.body_type ? `· ${car.body_type}` : ""}
        </p>
        <Link
          to={`/cars/${car.id}`}
          className="mt-1 line-clamp-1 text-base font-bold text-ink hover:text-brand"
        >
          {car.name}
        </Link>

        {specs.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-slate-600">
            {specs.map(({ icon: Icon, text }) => (
              <span key={String(text)} className="flex items-center gap-1.5 truncate">
                <Icon className="h-3.5 w-3.5 shrink-0 text-gold-600" />
                {text}
              </span>
            ))}
          </div>
        )}

        <div className="min-h-4 flex-1" />
        <div className="flex items-end justify-between gap-2 border-t border-cream-200 pt-3">
          <div>
            <p className="text-lg font-extrabold text-ink">{shortPrice(car.price)}</p>
            {car.location && (
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3 w-3" /> {car.location}
              </p>
            )}
          </div>
          <Link to={`/cars/${car.id}`} className="btn btn-sm btn-outline">
            Details
          </Link>
        </div>
        {footer && <div className="mt-3">{footer}</div>}
      </div>
    </article>
  );
}

export default CarCard;
