const uf = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 2 });

export function formatMoney(value, currency = "CLP") {
  if (value == null || value === "" || !Number.isFinite(Number(value))) return "—";
  const unit = (currency || "CLP").trim().toUpperCase();
  if (unit === "UF" || unit === "CLF") return `${uf.format(value)} UF`;

  try {
    return new Intl.NumberFormat("es-CL", {
      style: "currency",
      currency: unit,
    }).format(value);
  } catch {
    return `${value} ${unit}`;
  }
}
