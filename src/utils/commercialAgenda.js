export function commercialAgenda({today, active, crm, quotes, activities=[]}) {
  const events = activities.filter(a=>!a.done).map(a=>({date:a.date,time:a.time,key:"activity-"+a.id,activity:a}));
  for (const c of crm ?? []) {
    if (!c.followup) continue;
    events.push({
      kind:"Seguimiento", date:c.followup, time:c.followupTime?.slice(0,5), title:c.name || c.email,
      detail:[c.channel || "Seguimiento", c.task].filter(Boolean).join(" · "),
      to:"/admin/crm", state:{alertEmail:c.email}, key:"crm-"+c.email,
    });
  }
  for (const p of active) {
    if (!p.deadline) continue;
    events.push({
      kind:"Entrega", date:p.deadline, title:p.name, detail:"Entrega · "+p.client,
      to:"/admin/commercial-projects", state:{ref:p.ref}, key:"project-"+p.id,
    });
  }
  for (const q of quotes?.rows ?? []) {
    if (q.status !== "sent" || !q.deadline || q.project_id) continue;
    const date = q.deadline.split("/").reverse().join("-");
    if (date < today) continue;
    events.push({
      kind:"Cotización", date, title:q.ref, detail:"Vence la cotización",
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

// Calendar days are already in Chilean time. Use UTC for arithmetic only.
export function agendaMonth(day, offset = 0) {
  const [year, month] = day.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1 + offset, 1));
  const count = new Date(Date.UTC(year, month + offset, 0)).getUTCDate();
  const prefix = start.toISOString().slice(0,7);
  return {
    label: start.toLocaleDateString("es-CL", {month:"long",year:"numeric",timeZone:"UTC"}),
    column: (start.getUTCDay()+6)%7+1,
    days: Array.from({length:count}, (_,i)=>prefix+"-"+String(i+1).padStart(2,"0")),
  };
}

const normalize = value => value.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();

export function filterAgenda(groups, {crm,projects,rows,query,type}) {
  const contacts = new Map((crm || []).map(c=>[c.email,c]));
  const contracts = new Map(projects.map(p=>[p.ref,p]));
  const words = normalize(query).split(/\s+/).filter(Boolean);
  function matches({activity, title, detail, state, kind}) {
    if (type && type!==kind && type!==activity?.type) return false;
    if (!words.length) return true;
    const ref = activity?.ref || state?.ref || state?.quoteRef;
    const email = activity?.email || state?.alertEmail;
    const project = contracts.get(ref);
    const contact = contacts.get(email);
    const text = normalize([title,detail,activity?.title,activity?.type,ref,email,
      project?.name,project?.client,contact?.name,contact?.company].join(" "));
    return words.every(word=>text.includes(word));
  }
  const filtered = Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.filter(matches)]));
  const completed = (rows || []).filter(activity=>activity.done && matches({activity}));
  return {filtered,completed};
}
