import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Car,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Settings,
  ShoppingCart,
  Receipt,
  User,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { http } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { Avatar } from "../ui";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/cars", label: "Browse Cars" },
  { to: "/sell", label: "Sell Your Car" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function Logo({ to = "/", light = false }) {
  return (
    <Link to={to} className="flex items-center gap-2" aria-label="CarHub home">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
          light ? "bg-cream-100 text-ink" : "bg-ink text-cream-100"
        }`}
      >
        <Car className="h-5 w-5" />
      </span>
      <span className={`text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`}>
        Car<span className="text-brand">Hub</span>
      </span>
    </Link>
  );
}

function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { count: cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [unread, setUnread] = useState(0);
  const menuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Page bodlale mobile menu ar dropdown bondho.
  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // Na-pora message er shonkha.
  useEffect(() => {
    if (!user) return;
    let alive = true;
    const load = () =>
      http
        .get("/messages/unread-count")
        .then((res) => alive && setUnread(res.data.count))
        .catch(() => {});
    load();
    const t = setInterval(load, 30000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [user, location.pathname, location.search]);

  const handleLogout = () => {
    logout();
    toast.success("Logged out");
    navigate("/");
  };

  const linkClass = ({ isActive }) =>
    `rounded-full px-3.5 py-2 text-sm font-semibold transition ${
      isActive ? "bg-ink text-white" : "text-slate-600 hover:bg-cream-200 hover:text-ink"
    }`;

  return (
    <header
      className={`sticky top-0 z-50 border-b transition ${
        scrolled
          ? "border-gold-300/70 bg-cream-100/90 shadow-soft backdrop-blur"
          : "border-transparent bg-cream-100"
      }`}
    >
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link
                to="/cart"
                className="btn-icon relative text-slate-600"
                aria-label={`Cart${cartCount ? `, ${cartCount} item(s)` : ""}`}
              >
                <ShoppingCart className="h-5 w-5" />
                {cartCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                    {cartCount > 9 ? "9+" : cartCount}
                  </span>
                )}
              </Link>
              <Link
                to="/messages"
                className="btn-icon relative text-slate-600"
                aria-label={`Messages${unread ? `, ${unread} unread` : ""}`}
              >
                <MessageCircle className="h-5 w-5" />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Link>

              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenu((m) => !m)}
                  className="flex items-center gap-2 rounded-full border border-gold-300 bg-white py-1 pl-1 pr-3 transition hover:shadow-soft"
                  aria-expanded={menu}
                  aria-haspopup="menu"
                >
                  <Avatar name={user.name} size="h-8 w-8 text-xs" />
                  <span className="hidden max-w-28 truncate text-sm font-semibold sm:block">
                    {user.name}
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                </button>

                {menu && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 animate-fade-up overflow-hidden rounded-2xl border border-gold-300/70 bg-white py-2 shadow-lift"
                  >
                    <div className="border-b border-cream-200 px-4 pb-3 pt-1">
                      <p className="truncate font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                    </div>
                    {isAdmin && (
                      <MenuLink to="/admin" icon={LayoutDashboard}>
                        Admin panel
                      </MenuLink>
                    )}
                    <MenuLink to="/account" icon={User}>
                      My account
                    </MenuLink>
                    <MenuLink to="/account?tab=orders" icon={Receipt}>
                      My orders
                    </MenuLink>
                    <MenuLink to="/sell" icon={Plus}>
                      Sell a car
                    </MenuLink>
                    <MenuLink to="/messages" icon={MessageCircle}>
                      Messages {unread > 0 && `(${unread})`}
                    </MenuLink>
                    <MenuLink to="/account?tab=settings" icon={Settings}>
                      Settings
                    </MenuLink>
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" /> Log out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn btn-ghost">
                Log in
              </Link>
              <Link to="/register" className="btn btn-dark">
                Sign up
              </Link>
            </div>
          )}

          <button
            className="btn-icon lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-gold-300/60 bg-cream-100 lg:hidden">
          <nav className="container-page flex flex-col gap-1 py-3">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
                {l.label}
              </NavLink>
            ))}
            {!user && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" className="btn btn-outline">
                  Log in
                </Link>
                <Link to="/register" className="btn btn-dark">
                  Sign up
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

function MenuLink({ to, icon: Icon, children }) {
  return (
    <Link
      to={to}
      role="menuitem"
      className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-cream-100"
    >
      <Icon className="h-4 w-4 text-slate-400" /> {children}
    </Link>
  );
}

export default Navbar;
