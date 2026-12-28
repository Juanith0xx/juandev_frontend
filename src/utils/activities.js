export const activityKey = account => "jd-activities:"+account;

export function readActivities(account) {
  if (!account) return [];
  const rows = JSON.parse(localStorage.getItem(activityKey(account)) || "[]");
  if (!Array.isArray(rows)) throw new Error("Actividades no disponibles");
  return rows;
}

export function reminders(rows, now=new Date()) {
  const parts = new Intl.DateTimeFormat("sv-SE",{
    timeZone:"America/Santiago", year:"numeric", month:"2-digit", day:"2-digit",
    hour:"2-digit",minute:"2-digit",hourCycle:"h23"
  }).formatToParts(now);
  const {year,month,day,hour,minute}=Object.fromEntries(parts.map(p=>[p.type,p.value]));
  const today=year+"-"+month+"-"+day;
  const current=Date.parse(today+"T"+hour+":"+minute+"Z");
  return rows.filter(a=>!a.done && a.notice!=="" &&
    Date.parse(a.date+"T"+a.time+"Z")-Number(a.notice)*60000<=current)
    .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
    .map(a=>({id:"activity:"+a.id+":"+a.version,activityId:a.id,kind:"activity",
      channel:a.type,name:a.title,date:a.date.split("-").reverse().join("/"),hour:a.time,overdue:a.date<today}));
}
