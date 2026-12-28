// Both dates are calendar days in Chile. UTC keeps the interval independent of DST.
export function projectPriorities({today, active}, projects) {
  const rows = [];
  for (const project of active) {
    const days = (Date.parse(project.deadline) - Date.parse(today)) / 86400000;
    const lowMargin = project.margin != null && project.margin < 0.2;
    const delivery = days < 0 ? "late" : days <= 7 ? "soon" : null;
    if (delivery || lowMargin) {
      const rank = days < 0 ? 0 : days === 0 ? 1 : delivery ? 3 : 4;
      rows.push({project, delivery, lowMargin, days, rank});
    }
  }
  for (const project of projects) {
    if (project.stage === "done" && project.balance > 0) {
      rows.push({project, collection:true, rank:2});
    }
  }
  return rows.sort((a,b)=>a.rank-b.rank || a.days-b.days || a.project.name.localeCompare(b.project.name,"es"));
}
