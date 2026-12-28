import {localDay} from "./businessSummary.js";

export async function loadQuotes(getPage, signal) {
  const rows = new Map();
  let offset = 0, pending, accepted;
  while (!signal.aborted) {
    const page = await getPage(offset, signal);
    if (!offset) {
      pending = page.pending;
      accepted = page.accepted;
    }
    const previous = rows.size;
    for (const {id, created_at, status, total, snapshot, project_id, deadline} of page.rows) {
      rows.set(id, {created_at, status, total, currency:snapshot.currency, project_id, deadline, ref:snapshot.ref});
    }
    if (!page.more) return {pending, accepted, rows:[...rows.values()]};
    if (rows.size === previous) throw new Error("Historial incompleto");
    offset += page.rows.length;
  }
}

export function commercialAnalytics(f, projects, quotes) {
  const keys = new Set(f.months.map(m => m.key));
  const inPeriod = at => at && keys.has(localDay(new Date(at)).slice(0,7));
  const toCLP = item => item.currency === "UF" && !f.rate ? null :
    Math.round(item.total * (item.currency === "UF" ? f.rate : 1));
  const add = (a,b) => a == null || b == null ? null : a+b;
  const issued = quotes?.rows.filter(q => q.status !== "draft" && inPeriod(q.created_at));
  const won = issued?.filter(q => q.status === "accepted").length;
  const potential = issued?.filter(q => q.status === "sent" && !q.project_id)
    .reduce((sum,q) => add(sum,toCLP(q)),0);
  const grouped = new Map();
  let count = 0, total = 0;
  for (const p of projects) {
    if (p.stage === "cancelled" || !inPeriod(p.events.find(e=>e.action==="created")?.at)) continue;
    const name = p.name.trim();
    const row = grouped.get(name) || {name,count:0,value:0};
    row.count++;
    row.value = add(row.value,toCLP(p));
    grouped.set(name,row);
    count++;
    total = add(total,toCLP(p));
  }
  const services = [...grouped.values()].sort((a,b)=>b.count-a.count || b.value-a.value);
  return {services, count, ticket:count && total!=null ? Math.round(total/count) : null,
    won, issued:issued?.length, conversion:issued?.length ? won/issued.length : null,
    potential, projection:add(f.balance,potential)};
}
