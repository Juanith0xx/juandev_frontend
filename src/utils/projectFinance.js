export function projectFinance(project,uf){
  const cancelled=new Set(project.events.filter(e=>e.action==="voidCost").map(e=>e.target));
  const entries=project.events.filter(e=>e.action==="cost"&&!cancelled.has(e.id));
  let minutes=0,labor=0,expenses=0;
  for(const e of entries){
    if(e.kind==="time"){minutes+=e.minutes;labor+=e.amount}
    else expenses+=e.amount;
  }
  const [hours,rate,infra=0,other=0]=project.costs||[];
  const estimate=hours!==""&&rate!==""&&hours!=null&&rate!=null?
    Math.round(hours*rate+Number(infra)+Number(other)):null;
  const factor=project.currency==="UF"?uf?.value:1;
  const revenue=factor?Math.round(project.total*factor):null;
  const received=factor?Math.round(project.paid*factor):null;
  const cost=labor+expenses;
  const profit=revenue==null||!entries.length?null:revenue-cost;
  const plannedMinutes=hours==null||hours===""?null:Math.round(Number(hours)*60);
  const paymentRatio=Number(project.total)>0?Number(project.paid)/Number(project.total):null;
  const distribution=Math.max(cost,revenue||0);
  const segments=cost>0?[labor/distribution,cost/distribution]:null;
  return {plannedMinutes,paymentRatio,segments,cancelled,entries,minutes,labor,expenses,cost,estimate,revenue,received,profit,
    estimatedProfit:estimate==null||revenue==null?null:revenue-estimate,
    net:received==null?null:received-cost,margin:revenue&&profit!=null?profit/revenue:null};
}
