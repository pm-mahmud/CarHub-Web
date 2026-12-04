import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "./Navbar";

const COLUMNS = [
  {
    title: "Marketplace",
    links: [
      ["Browse cars", "/cars"],
      ["Featured cars", "/cars?featured=1"],
      ["Sell your car", "/sell"],
      ["SUVs", "/cars?body_type=SUV"],
      ["Sedans", "/cars?body_type=Sedan"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About us", "/about"],
      ["Contact", "/contact"],
      ["My account", "/account"],
      ["Admin login", "/admin/login"],
    ],
  },
];

function Footer() {
  return (
    <footer className="mt-20 bg-ink text-slate-300">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
            Bangladesh's friendly marketplace to buy and sell new, reconditioned and used cars —
            with verified listings and direct chat with sellers.
          </p>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-cream-100">
              {col.title}
            </h4>
            <ul className="space-y-2.5 text-sm">
              {col.links.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="transition hover:text-cream-100">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-cream-100">
            Get in touch
          </h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" /> Sylhet, Bangladesh
            </li>
            <li className="flex items-start gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" /> redwan78@gmail.com
            </li>
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" /> 1234567823456
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} CarHub · Red & Pm Industries Ltd. All rights reserved.</p>
          <p>Made by Redwan Hussan & Pavel Mahmud Raj · CSE, NEUB</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
