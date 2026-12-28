import {projectFinance} from "./projectFinance.js";

const chile=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Santiago"});
export const localDay=date=>chile.format(date);

export function businessSummary(projects,uf,period=6,now=new Date()){
  const today=localDay(now);
  const [year,month]=today.split("-").map(Number);
  const months=Array.from({length:period},(_,i)=>({
    key:new Date(Date.UTC(year,month-period+i,1)).toISOString().slice(0,7),
    income:0,labor:0,expenses:0
  }));
  const rate=uf?.date===today&&uf.value>0?uf.value:null;
  let contracted=0,balance=0,cost=0,missing=0,minutes=0;
  const active=[];
  for(const p of projects){
    const f=projectFinance(p,rate?uf:null);
    if(p.stage!=="cancelled"){
      const factor=p.currency==="UF"?rate:1;
      contracted=factor&&contracted!==null?contracted+f.revenue:null;
      balance=factor&&balance!==null?balance+Math.round(p.balance*factor):null;
      cost+=f.cost;
      if(!f.entries.length)missing++;
      if(p.stage!=="done")active.push({...p,margin:f.margin});
    }
    for(const e of p.events){
      if(e.action==="payment"){
        const bucket=months.find(m=>m.key===localDay(new Date(e.at)).slice(0,7));
        if(!bucket||bucket.income===null)continue;
        bucket.income=p.currency==="UF"&&!rate?null:bucket.income+Math.round(Number(e.amount)*(p.currency==="UF"?rate:1));
      }
    }
    for(const e of f.entries){
      const bucket=months.find(m=>m.key===e.day.slice(0,7));
      if(!bucket)continue;
      if(e.kind==="time"){bucket.labor+=e.amount;minutes+=e.minutes}
      else bucket.expenses+=e.amount;
    }
  }
  active.sort((a,b)=>(a.deadline||"9999").localeCompare(b.deadline||"9999"));
  const total=field=>months.reduce((s,m)=>s+m[field],0);
  const income=months.some(m=>m.income===null)?null:total("income");
  const labor=total("labor"),expenses=total("expenses");
  return {today,months,income,labor,expenses,minutes,active,contracted,balance,missing,rate,
    net:income===null?null:income-labor-expenses,
    margin:contracted&&!missing?(contracted-cost)/contracted:null};
}

export function monthlyCsv({months, today, rate}) {
  const rows = months.map(({key, income, labor, expenses}) => [
    key, income ?? "N/D", labor, expenses,
    income == null ? "N/D" : income - labor - expenses,
    today, rate == null ? "N/D" : String(Number(rate)).replace(".", ","),
  ].join(";"));
  return "\uFEFF" + [
    "Mes;Cobros CLP;Trabajo CLP;Gastos CLP;Resultado antes de impuestos CLP;Fecha de consulta;UF de referencia CLP",
    ...rows,
  ].join("\r\n") + "\r\n";
}
