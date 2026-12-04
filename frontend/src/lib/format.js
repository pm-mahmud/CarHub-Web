// Taka format — Bangladesh er moto lakh/crore comma: ৳ 65,00,000
export const formatPrice = (price) =>
  `৳ ${Math.round(Number(price) || 0).toLocaleString("en-IN")}`;

// Chhoto kore: ৳ 65 Lakh, ৳ 4.5 Crore
export const shortPrice = (price) => {
  const n = Number(price) || 0;
  if (n >= 1e7) return `৳ ${+(n / 1e7).toFixed(2)} Crore`;
  if (n >= 1e5) return `৳ ${+(n / 1e5).toFixed(1)} Lakh`;
  return formatPrice(n);
};

export const formatKm = (km) =>
  km === null || km === undefined ? "—" : `${Number(km).toLocaleString("en-IN")} km`;

export const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";

export const timeAgo = (iso) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const units = [
    ["year", 31536000],
    ["month", 2592000],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [name, secs] of units) {
    const v = Math.floor(s / secs);
    if (v >= 1) return `${v} ${name}${v > 1 ? "s" : ""} ago`;
  }
  return "just now";
};

export const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "U";
