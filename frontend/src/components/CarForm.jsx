import { useEffect, useRef, useState } from "react";
import { ImagePlus, Star, X } from "lucide-react";
import toast from "react-hot-toast";
import { http, imageUrl } from "../api";

const MAX_IMAGES = 8;
const MAX_SIZE = 5 * 1024 * 1024;

const FALLBACK_OPTIONS = {
  fuel_type: ["Petrol", "Diesel", "Hybrid", "Electric", "CNG"],
  transmission: ["Automatic", "Manual"],
  body_type: ["Sedan", "SUV", "Hatchback", "Coupe", "Wagon", "Convertible", "Pickup", "Microbus"],
  car_condition: ["New", "Reconditioned", "Used"],
};
const BRANDS = [
  "Toyota", "Honda", "Nissan", "Mitsubishi", "Suzuki", "Mazda", "Hyundai", "Kia", "Lexus",
  "BMW", "Mercedes-Benz", "Audi", "Volkswagen", "Porsche", "Land Rover", "Jaguar", "Ford",
  "Chevrolet", "Tesla", "MG", "Proton", "Tata", "Ferrari", "Lamborghini", "McLaren",
];
const CITIES = [
  "Dhaka", "Chattogram", "Sylhet", "Khulna", "Rajshahi", "Barishal", "Rangpur",
  "Mymensingh", "Cumilla", "Gazipur", "Narayanganj", "Cox's Bazar",
];

const FIELDS = [
  "name", "brand", "model", "year", "price", "mileage", "fuel_type", "transmission",
  "body_type", "car_condition", "color", "location", "description",
];

/**
 * Gari add/edit er form.
 *  initial  — edit korle purono gari (images shoho), notun hole null
 *  onSubmit — FormData pay; promise return kore
 *  admin    — true hole "Featured" ar "Sold" option dekhay
 */
function CarForm({ initial = null, onSubmit, submitLabel = "Save", admin = false }) {
  const [form, setForm] = useState(() =>
    Object.fromEntries(FIELDS.map((f) => [f, initial?.[f] ?? (f === "car_condition" ? "Used" : "")])),
  );
  const [flags, setFlags] = useState({
    featured: Boolean(initial?.featured),
    sold: Boolean(initial?.sold),
  });
  const [options, setOptions] = useState(FALLBACK_OPTIONS);
  const [existing] = useState(() => (initial?.images || []).filter((i) => i.id));
  const [removeIds, setRemoveIds] = useState([]);
  const [added, setAdded] = useState([]); // [{ file, url }]
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  // Page theke ber hole preview URL memory theke chere dei.
  const addedRef = useRef(added);
  addedRef.current = added;
  useEffect(() => () => addedRef.current.forEach((a) => URL.revokeObjectURL(a.url)), []);

  useEffect(() => {
    http.get("/cars/meta").then((r) => r.data.options && setOptions(r.data.options)).catch(() => {});
  }, []);

  const kept = existing.filter((i) => !removeIds.includes(i.id));
  const total = kept.length + added.length;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const pick = (fileList) => {
    const files = Array.from(fileList || []);
    const ok = files.filter((f) => f.type.startsWith("image/") && f.size <= MAX_SIZE);
    if (ok.length < files.length) toast.error("Some files were skipped (images only, max 5 MB each)");
    const room = MAX_IMAGES - total;
    if (ok.length > room) toast.error(`You can add up to ${MAX_IMAGES} photos`);
    setAdded((a) => [...a, ...ok.slice(0, room).map((file) => ({ file, url: URL.createObjectURL(file) }))]);
  };

  const dropAdded = (idx) => {
    URL.revokeObjectURL(added[idx].url);
    setAdded(added.filter((_, i) => i !== idx));
  };

  const suggestedTitle = [form.brand, form.model, form.year].filter(Boolean).join(" ");

  const submit = async (e) => {
    e.preventDefault();
    if (total === 0) return toast.error("Add at least one photo");
    const data = new FormData();
    FIELDS.forEach((f) => {
      const v = f === "name" ? form.name || suggestedTitle : form[f];
      if (v !== "" && v !== null && v !== undefined) data.append(f, v);
    });
    if (admin) {
      data.append("featured", flags.featured);
      if (initial) data.append("sold", flags.sold);
    }
    if (removeIds.length) data.append("removeImageIds", removeIds.join(","));
    added.forEach((a) => data.append("images", a.file));

    setSaving(true);
    try {
      await onSubmit(data);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <Section title="Basic information" hint="Tell buyers what you're selling.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Brand" required list="brand-list" value={form.brand} onChange={set("brand")} placeholder="e.g. Toyota" maxLength={60} />
            <Input label="Model" required value={form.model} onChange={set("model")} placeholder="e.g. Corolla Axio" maxLength={100} />
            <Input label="Model year" required type="number" min="1950" max={new Date().getFullYear() + 1} value={form.year} onChange={set("year")} placeholder="e.g. 2018" />
            <Input label="Price (৳)" required type="number" min="1" step="1" value={form.price} onChange={set("price")} placeholder="e.g. 2500000" />
            <div className="sm:col-span-2">
              <Input label="Listing title" value={form.name} onChange={set("name")} maxLength={150}
                placeholder={suggestedTitle || "e.g. Toyota Axio G 2018 — fresh condition"}
                help="Leave empty to use brand + model + year." />
            </div>
          </div>
          <datalist id="brand-list">{BRANDS.map((b) => <option key={b} value={b} />)}</datalist>
        </Section>

        <Section title="Details" hint="Specs help buyers find your car in filters.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Body type" required value={form.body_type} onChange={set("body_type")} options={options.body_type} />
            <Select label="Condition" required value={form.car_condition} onChange={set("car_condition")} options={options.car_condition} />
            <Select label="Fuel type" required value={form.fuel_type} onChange={set("fuel_type")} options={options.fuel_type} />
            <Select label="Transmission" required value={form.transmission} onChange={set("transmission")} options={options.transmission} />
            <Input label="Mileage (km)" type="number" min="0" value={form.mileage ?? ""} onChange={set("mileage")} placeholder="e.g. 45000" />
            <Input label="Color" value={form.color ?? ""} onChange={set("color")} placeholder="e.g. Pearl White" maxLength={30} />
            <div className="sm:col-span-2">
              <Input label="Location" required list="city-list" value={form.location ?? ""} onChange={set("location")} placeholder="e.g. Dhaka" maxLength={80} />
              <datalist id="city-list">{CITIES.map((c) => <option key={c} value={c} />)}</datalist>
            </div>
          </div>
        </Section>

        <Section title="Description" hint="Service history, extra features, reason for selling...">
          <textarea className="input min-h-36" required maxLength={5000} value={form.description} onChange={set("description")}
            placeholder="Single owner, all papers up to date, recently serviced..." />
          <p className="help text-right">{form.description.length}/5000</p>
        </Section>
      </div>

      <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <Section title={`Photos (${total}/${MAX_IMAGES})`} hint="The first photo is the cover.">
          <div className="grid grid-cols-3 gap-2">
            {kept.map((img, i) => (
              <Thumb key={img.id} src={imageUrl(img.filename)} cover={i === 0}
                onRemove={() => setRemoveIds([...removeIds, img.id])} />
            ))}
            {added.map((a, i) => (
              <Thumb key={a.url} src={a.url} cover={kept.length === 0 && i === 0} isNew onRemove={() => dropAdded(i)} />
            ))}
            {total < MAX_IMAGES && (
              <button type="button" onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files); }}
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-gold-300 bg-cream-50 text-xs font-semibold text-slate-500 transition hover:border-brand hover:text-brand">
                <ImagePlus className="h-6 w-6" />
                Add
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" multiple hidden accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
          {removeIds.length > 0 && (
            <button type="button" className="mt-2 text-xs font-semibold text-brand hover:underline" onClick={() => setRemoveIds([])}>
              Undo removed photos
            </button>
          )}
          <p className="help">JPG, PNG, WEBP or GIF · max 5 MB each · drag & drop works</p>
        </Section>

        {admin && (
          <Section title="Admin options">
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
              <span className="flex items-center gap-2"><Star className="h-4 w-4 text-gold-500" /> Featured on homepage</span>
              <input type="checkbox" className="h-5 w-5 accent-brand" checked={flags.featured}
                onChange={(e) => setFlags({ ...flags, featured: e.target.checked })} />
            </label>
            {initial && (
              <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
                Marked as sold
                <input type="checkbox" className="h-5 w-5 accent-brand" checked={flags.sold}
                  onChange={(e) => setFlags({ ...flags, sold: e.target.checked })} />
              </label>
            )}
          </Section>
        )}

        <button type="submit" disabled={saving} className="btn btn-primary btn-lg w-full">
          {saving ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}

function Section({ title, hint, children }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-bold">{title}</h2>
      {hint && <p className="mb-4 text-sm text-slate-500">{hint}</p>}
      {!hint && <div className="mb-4" />}
      {children}
    </section>
  );
}

function Input({ label, help, required, ...props }) {
  return (
    <label className="block">
      <span className="label">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      <input className="input" required={required} {...props} />
      {help && <span className="help block">{help}</span>}
    </label>
  );
}

function Select({ label, options = [], required, ...props }) {
  return (
    <label className="block">
      <span className="label">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      <select className="input" required={required} {...props}>
        <option value="">Select...</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

function Thumb({ src, cover, isNew, onRemove }) {
  return (
    <div className={`relative aspect-square overflow-hidden rounded-xl ${isNew ? "ring-2 ring-emerald-500" : ""}`}>
      <img src={src} alt="" className="h-full w-full object-cover" />
      {cover && (
        <span className="absolute bottom-1 left-1 rounded-full bg-ink/80 px-2 py-0.5 text-[10px] font-bold text-white">
          Cover
        </span>
      )}
      <button type="button" onClick={onRemove} aria-label="Remove photo"
        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-red-600 shadow hover:bg-white">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export default CarForm;
