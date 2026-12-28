export function commercialAgenda({today, active, crm, quotes}) {
  const events = [];
  for (const c of crm ?? []) {
    if (!c.followup) continue;
    events.push({
      date:c.followup, time:c.followupTime?.slice(0,5), title:c.name || c.email,
      detail:[c.channel || "Seguimiento", c.task].filter(Boolean).join(" · "),
      to:"/admin/crm", state:{alertEmail:c.email}, key:"crm-"+c.email,
    });
  }
  for (const p of active) {
    if (!p.deadline) continue;
    events.push({
      date:p.deadline, title:p.name, detail:"Entrega · "+p.client,
      to:"/admin/commercial-projects", state:{ref:p.ref}, key:"project-"+p.id,
    });
  }
  for (const q of quotes?.rows ?? []) {
    if (q.status !== "sent" || !q.deadline || q.project_id) continue;
    const date = q.deadline.split("/").reverse().join("-");
    if (date < today) continue;
    events.push({
      date, title:q.ref, detail:"Vence la cotización",
      to:"/admin/quotes", state:{quoteRef:q.ref}, key:"quote-"+q.ref,
    });
  }
  const groups = {today:[],late:[],week:[],later:[]};
  for (const event of events) {
    const days = (Date.parse(event.date)-Date.parse(today))/86400000;
    const group = days < 0 ? "late" : days === 0 ? "today" : days <= 7 ? "week" : "later";
    groups[group].push(event);
  }
  for (const group of Object.values(groups)) {
    group.sort((a,b)=>a.date.localeCompare(b.date) ||
      (a.time || "24:00").localeCompare(b.time || "24:00"));
  }
  return groups;
}
