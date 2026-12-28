import {useEffect,useState} from "react";
import {FiClock,FiDollarSign,FiTrendingUp} from "react-icons/fi";
import api from "../../api/axios";
import {formatMoney} from "../../utils/formatMoney";
import {projectFinance} from "../../utils/projectFinance";

const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Santiago"}).format(new Date());
const duration=n=>Math.floor(n/60)+" h "+n%60+" min";
const money=n=>formatMoney(n);
export default function ProjectFinance({project:p,busy,setBusy,onChange}){
  const [uf,setUF]=useState(null);
  const [kind,setKind]=useState("time");
  const [error,setError]=useState("");
  const [day,setDay]=useState(today);
  useEffect(()=>{
    let active=true;
    api.get("/quote-catalog/uf").then(({data})=>{if(active)setUF(data.date===day?data:false)})
      .catch(()=>{if(active)setUF(false)});
    const timer=setInterval(()=>setDay(today()),60000);
    return ()=>{active=false;clearInterval(timer)};
  },[day]);
  const f=projectFinance(p,uf);
  const locked=busy||p.stage==="cancelled";
  async function record(data,form){
    if(locked)return;
    setError("");
    setBusy(true);
    try{
      const response=await api.patch("/commercial-projects/"+p.id,{...data,revision:p.revision});
      onChange({...p,...response.data});
      form?.reset();
    }catch(err){setError(err.response?.data?.message||"No se pudo confirmar el registro. Recarga la ficha antes de repetirlo.")}
    finally{setBusy(false)}
  }
  function submit(e){
    e.preventDefault();
    const form=e.currentTarget;
    const data=Object.fromEntries(new FormData(form));
    const values=kind==="time"?{minutes:Number(data.hours)*60+Number(data.minutes),rate:Number(data.rate)}:
      {category:data.category,amount:Number(data.amount)};
    if(kind==="time"&&(!values.minutes||values.minutes>1440))return setError("Registra entre un minuto y 24 horas.");
    record({action:"cost",kind,...values,note:data.note,day:data.day,
      phaseIndex:data.phase===""?null:Number(data.phase)},form);
  }
  const percent=n=>n.toLocaleString("es-CL",{style:"percent",maximumFractionDigits:2});
  const movements=p.events.filter(e=>["payment","cost","voidCost"].includes(e.action));
  const originals=new Map(movements.filter(e=>e.action==="cost").map(e=>[e.id,e]));
  const loss=f.profit!=null&&f.profit<0;
  const tone=loss?"loss":f.margin==null?"":f.margin<0.2?"low":"good";
  function equivalent(value,currency="CLP"){
    if(!uf||value==null)return null;
    return <small>≈ {currency==="UF"?money(Math.round(value*uf.value)):formatMoney(value/uf.value,"UF")}</small>;
  }
  return <section className="cp-finance">
    <div className="quote-head">
      <h3><FiTrendingUp/> Control financiero</h3>
      <small>{uf?"1 UF = $"+uf.value.toLocaleString("es-CL")+" · "+uf.date.split("-").reverse().join("/"):
        uf===false?"UF no disponible · Conversión pendiente":"Consultando UF…"}</small>
    </div>
    {p.breakdown && <small>{p.breakdown.fees?"Registra pagos líquidos.":"Registra pagos sin IVA."}
      {p.breakdown.charge>0 && " "+p.breakdown.grossLabel+" "+money(p.breakdown.gross)+" · "+p.breakdown.taxLabel+" "+money(p.breakdown.charge)}
    </small>}
    <div className="cp-payments">
      <div className="cp-totals">
        {[[p.breakdown?.label || "Inversión",p.total],["Recibido",p.paid],["Saldo pendiente",p.balance]].map(([label,value])=>
          <div key={label}>{label}<strong>{formatMoney(value,p.currency)}</strong>{equivalent(value,p.currency)}</div>)}
      </div>
      <div className="quote-head">
        <small>{p.plan?.length?"Plan acordado · "+p.plan.map(m=>m.name+" "+m.percent+" %").join(" · "):"Pagos recibidos"}</small>
        <strong>{f.paymentRatio==null?"Sin monto":percent(f.paymentRatio)+" cobrado"}</strong>
      </div>
      {f.paymentRatio!=null && <progress aria-label="Porcentaje cobrado" max={1} value={f.paymentRatio}/>}
    </div>
    <div className="cp-visual">
      <div>
        <h4>{loss||f.revenue==null?"Distribución de costos":"Distribución del contrato"}</h4>
        <div className="cp-chart">
          <div aria-hidden="true" className={f.segments?"cp-donut populated":"cp-donut"} style={f.segments?{
            "--work":f.segments[0]*100+"%","--cost":f.segments[1]*100+"%"
          }:{}}>
            <strong>{f.segments?money(f.cost):"—"}<small>Costo total</small></strong>
          </div>
          <div className="cp-legend">
            {[["Trabajo",f.labor],["Gastos",f.expenses],[loss?"Pérdida":"Utilidad",f.profit]].map(([label,value],i)=>
              <div key={label}><span className={"cp-dot dot-"+(i===2&&loss?"loss":i)}/>{label}<strong>{money(value)}</strong></div>)}
            <small>Acumulado · {money(f.cost)}</small>{equivalent(f.cost)}
          </div>
        </div>
      </div>
      <div>
        <div className="quote-head"><h4>Margen sobre contrato</h4>
          <strong className={"cp-tone "+tone}>{!f.entries.length?"Sin costos registrados":f.margin==null?"Sin calcular":percent(f.margin)}</strong>
        </div>
        {tone==="low" && <small>Margen inferior al 20 %</small>}
        {loss && <small>Los costos superan el contrato en {money(-f.profit)}.</small>}
        <div className="quote-head cp-hours"><h4><FiClock/> Horas trabajadas</h4><strong className={f.plannedMinutes!=null&&f.minutes>f.plannedMinutes?"cp-tone low":""}>{duration(f.minutes)}</strong></div>
        {f.plannedMinutes==null?<small>Sin estimación de horas en la cotización</small>:<>
          {f.plannedMinutes>0 && <progress aria-label="Horas consumidas" max={f.plannedMinutes} value={Math.min(f.minutes,f.plannedMinutes)}/>}
          <small>Estimado · {duration(f.plannedMinutes)} · {f.minutes>f.plannedMinutes?"Exceso de ":"Disponible "}{duration(Math.abs(f.plannedMinutes-f.minutes))}</small>
        </>}
      </div>
    </div>
    <div className="cp-totals">
      {[["Utilidad estimada",f.estimatedProfit],["Utilidad sobre lo contratado",f.profit],["Resultado sobre lo cobrado",f.net]].map(([label,value])=>
        <div key={label}>{label}<strong className={value<0?"cp-tone loss":""}>{money(value)}</strong>{equivalent(value)}</div>)}
    </div>
    <small>Uso interno · Antes de impuestos. La utilidad usa el contrato menos los costos registrados. El resultado usa solo los cobros menos esos costos. Equivalencias según la UF del día.</small>
    {f.estimate==null && <small>Sin estimación de costos en la cotización.</small>}
    {f.estimate!=null&&f.cost>f.estimate && <p role="alert">El costo supera lo estimado en {money(f.cost-f.estimate)}.</p>}
    {p.stage!=="cancelled" && <details>
      <summary>Registrar horas o gastos</summary>
      <form onSubmit={submit} key={kind}>
        <div className="quote-head">
          <button type="button" disabled={busy} aria-pressed={kind==="time"} onClick={()=>setKind("time")}><FiClock/>Horas</button>
          <button type="button" disabled={busy} aria-pressed={kind==="expense"} onClick={()=>setKind("expense")}><FiDollarSign/>Gastos</button>
        </div>
        <div className="quote-fields">
          <label>Fecha<input required type="date" name="day" defaultValue={day} max={day}/></label>
          <label>Etapa<select name="phase"><option value="">General</option>{p.workflow?.phases.map((phase,i)=><option key={i} value={i}>{phase.name}</option>)}</select></label>
          {kind==="time"?<>
            <div className="quote-fields">
              <label>Horas<input type="number" name="hours" min="0" max="24" defaultValue="0"/></label>
              <label>Minutos<input type="number" name="minutes" min="0" max="59" defaultValue="0"/></label>
            </div>
            <label>Costo por hora (CLP)<input type="number" name="rate" required min="1" max="100000000" defaultValue={p.costs?.[1]||""}/></label>
          </>:<>
            <label>Categoría<select name="category">{["Hosting","Licencias","Servicios externos","Otros"].map(c=><option key={c}>{c}</option>)}</select></label>
            <label>Gasto (CLP)<input type="number" name="amount" required min="1" max="999999999999"/></label>
          </>}
        </div>
        <label>Detalle interno<input name="note" maxLength={400}/></label>
        <button className="theme-btn-primary" disabled={busy}>{kind==="time"?"Registrar horas":"Registrar gasto"}</button>
      </form>
    </details>}
    {error && <p role="alert">{error}</p>}
    <details>
      <summary>Movimientos financieros · {movements.length}</summary>
      {!movements.length && <p className="cp-event">Aún no hay pagos ni costos registrados.</p>}
      {movements.map((event,i)=>{
        const reversal=event.action==="voidCost";
        const payment=event.action==="payment";
        const e=reversal?originals.get(event.target):event;
        if(!e)return null;
        const currency=payment?p.currency:"CLP";
        const voided=!reversal&&f.cancelled.has(e.id);
        const date=event.at?new Date(event.at).toLocaleString("es-CL",{timeZone:"America/Santiago",hourCycle:"h23"}):"";
        return <div key={event.id||i} className="cp-event quote-head">
          <div><strong>{reversal?"Anulación · ":""}{payment?"Pago recibido":e.kind==="time"?duration(e.minutes)+" × "+money(e.rate)+"/h":e.category}{voided?" · Anulado":""}</strong>
            <small>{date}{e.phase?" · "+e.phase:""}</small>
            {e.day && <small>Fecha del costo · {e.day.split("-").reverse().join("/")}</small>}{e.note}</div>
          <div><strong>{voided?"":payment||reversal?"+ ":"− "}{formatMoney(e.amount,currency)}</strong>{equivalent(e.amount,currency)}</div>
          {!payment&&!reversal&&!voided && <button disabled={locked} onClick={()=>{if(window.confirm("¿Anular este costo de "+money(e.amount)+"?"))record({action:"voidCost",target:e.id})}}>Anular</button>}
        </div>;
      })}
    </details>
  </section>;
}
