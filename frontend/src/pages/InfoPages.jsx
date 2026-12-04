import { Link } from "react-router-dom";
import { Car, GraduationCap, Mail, MapPin, MessageCircle, Phone, ShieldCheck, Users } from "lucide-react";

const TEAM = [
  { name: "Redwan Hussan", img: "/redwan.jpg", email: "redwan78@gmail.com" },
  { name: "Pavel Mahmud Raj", img: "/pavel-sm.jpg", email: "pabvel12@gmail.com" },
];

export function About() {
  return (
    <div className="container-page py-12">
      <div className="mx-auto max-w-3xl text-center">
        <p className="eyebrow">About CarHub</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
          A simpler way to buy and sell cars in Bangladesh
        </h1>
        <p className="mt-5 text-lg text-slate-600">
          CarHub connects car buyers and sellers directly. Browse listings with real specs,
          chat with owners, and close the deal — all in one place.
        </p>
      </div>

      <div className="mt-14 grid gap-5 sm:grid-cols-3">
        {[
          [Car, "Real listings", "Every car has photos, specs and a seller you can talk to."],
          [ShieldCheck, "Moderated", "Admins review listings and remove anything suspicious."],
          [MessageCircle, "Direct chat", "No middlemen — talk straight to the person selling."],
        ].map(([Icon, title, text]) => (
          <div key={title} className="card p-6">
            <Icon className="h-8 w-8 text-gold-600" />
            <h3 className="mt-3 text-lg font-bold">{title}</h3>
            <p className="mt-1 text-sm text-slate-600">{text}</p>
          </div>
        ))}
      </div>

      <section className="mt-20">
        <div className="text-center">
          <p className="eyebrow flex items-center justify-center gap-2">
            <GraduationCap className="h-4 w-4" /> The team
          </p>
          <h2 className="section-title mt-2">Built by students of CSE, NEUB</h2>
          <p className="mt-2 text-slate-600">CarHub is a full-stack project by Redwan Hussan & Pavel Mahmud Raj.</p>
        </div>
        <div className="mx-auto mt-10 grid max-w-2xl gap-6 sm:grid-cols-2">
          {TEAM.map((m) => (
            <div key={m.name} className="card overflow-hidden text-center">
              <img src={m.img} alt={m.name} className="aspect-square w-full object-cover" />
              <div className="p-5">
                <h3 className="text-lg font-bold">{m.name}</h3>
                <p className="text-sm text-slate-500">Full-stack developer</p>
                <a href={`mailto:${m.email}`} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                  <Mail className="h-3.5 w-3.5" /> {m.email}
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-3xl rounded-2xl border border-gold-300/70 bg-white/60 p-5 text-xs leading-relaxed text-slate-500">
        <p className="font-semibold text-slate-700">Photo credits for demo listings</p>
        <p className="mt-1">
          Toyota Premio, Noah, Corolla Axio and Honda Vezel photos by Tokumeigakarinoaoshima; Toyota Land
          Cruiser Prado photos by EurovisionNim — via{" "}
          <a className="underline" href="https://commons.wikimedia.org" target="_blank" rel="noreferrer">Wikimedia Commons</a>,{" "}
          <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>,
          resized and cropped. Toyota Allion and Harrier photos by TTTNIS (CC0). Other car photos from{" "}
          <a className="underline" href="https://unsplash.com" target="_blank" rel="noreferrer">Unsplash</a>. Full list:{" "}
          <code>backend/seed/CREDITS.md</code>.
        </p>
      </section>
    </div>
  );
}

export function Contact() {
  return (
    <div className="container-page py-12">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Contact</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">We'd love to hear from you</h1>
        <p className="mt-4 text-slate-600">
          Questions about a listing, your account or the project? Reach the developers directly.
        </p>
      </div>

      <div className="mx-auto mt-12 grid max-w-4xl gap-5 md:grid-cols-3">
        <ContactCard icon={Mail} title="Email">
          <a className="block hover:text-brand" href="mailto:redwan78@gmail.com">redwan78@gmail.com</a>
          <a className="block hover:text-brand" href="mailto:pabvel12@gmail.com">pabvel12@gmail.com</a>
        </ContactCard>
        <ContactCard icon={Phone} title="Phone">
          <p>1234567823456</p>
        </ContactCard>
        <ContactCard icon={MapPin} title="Location">
          <p>North East University Bangladesh, Sylhet</p>
        </ContactCard>
      </div>

      <div className="mx-auto mt-10 max-w-4xl rounded-3xl bg-ink p-8 text-center text-white">
        <Users className="mx-auto h-8 w-8 text-gold-500" />
        <p className="mt-3 text-lg font-bold">Questions about a specific car?</p>
        <p className="mt-1 text-slate-300">The fastest way is to message the seller from the car's page.</p>
        <Link to="/cars" className="btn mt-5 bg-cream-100 text-ink hover:bg-white">Browse cars</Link>
      </div>
    </div>
  );
}

function ContactCard({ icon: Icon, title, children }) {
  return (
    <div className="card p-6 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cream-200">
        <Icon className="h-6 w-6 text-gold-600" />
      </span>
      <h3 className="mt-3 font-bold">{title}</h3>
      <div className="mt-1 space-y-0.5 text-sm text-slate-600">{children}</div>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-8xl font-extrabold text-gold-300">404</p>
      <h1 className="mt-4 text-2xl font-bold">This road leads nowhere</h1>
      <p className="mt-2 text-slate-600">The page you're looking for doesn't exist.</p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn btn-dark">Go home</Link>
        <Link to="/cars" className="btn btn-outline">Browse cars</Link>
      </div>
    </div>
  );
}
