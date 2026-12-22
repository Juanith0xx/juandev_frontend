import { formatMoney } from "./formatMoney";

export function convertRate(rate, from, to, uf) {
  if (rate == null || rate === "") return "";
  if (from === to) return Number(rate);
  if (!uf) return "";
  const cents = Math.round(uf.value * 100);
  return to === "UF" ? Math.round(Number(rate) * 10000 / cents) / 100
    : Math.round(Math.round(Number(rate) * 100) * cents / 10000);
}

export function priceIn(item, currency, uf) {
  const base = item.base ?? item;
  return convertRate(base.rate, base.currency, currency, uf);
}

export function equivalent(row, uf) {
  if (!uf || row.rate == null || row.rate === "") return "";
  const target = row.currency === "UF" ? "CLP" : "UF";
  return " ≈ " + formatMoney(priceIn(row, target, uf), target);
}

export function ufLabel(uf) {
  const pesos = uf.value.toLocaleString("es-CL", {minimumFractionDigits:2});
  return "1 UF = $" + pesos + " · " + uf.date.split("-").reverse().join("/");
}
