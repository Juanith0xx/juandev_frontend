import ProjectFinance from "./ProjectFinance";
import ProjectWorkflow from "./ProjectWorkflow";
import {useState,useEffect,useRef} from "react";
import {Link,useLocation} from "react-router-dom";
import {FiCalendar,FiChevronRight,FiFileText,FiX} from "react-icons/fi";
import api from "../../api/axios";
import {formatMoney} from "../../utils/formatMoney";
import "../../styles/quotes.css";
import "../../styles/commercial.css";

const stages={pending:"Pendiente de inicio",active:"En desarrollo",review:"En revisión",
  waiting:"Esperando al cliente",done:"Finalizado",cancelled:"Cancelado"};
const options=Object.entries(stages).map(([key,label])=><option key={key} value={key}>{label}</option>);
const date=value=>value?value.split("-").reverse().join("/"):"Sin definir";
const url="/commercial-projects";

function Details({project:p,onClose,onChange}){
  const paymentForm=useRef(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [stage,setStage]=useState(p.stage);
  const [progress,setProgress]=useState(p.progress);
  const money=n=>formatMoney(n,p.currency);
  async function save(e,action){
    e.preventDefault();
    if(busy)return;
    const data=Object.fromEntries(new FormData(e.currentTarget));
    if(action==="payment"){
      if(!window.confirm("¿Registrar "+money(data.amount)+" como pago recibido de "+p.client+"?"))return;
    }else Object.assign(data,{stage,progress});
    setBusy(true);
    setError("");
    try{
      const {data:updated}=await api.patch(url+"/"+p.id,{...data,revision:p.revision,action});
      window.dispatchEvent(new Event("crm-updated"));
      if(action==="payment")paymentForm.current.reset();
      else e.target.elements.namedItem("note").value="";
      onChange({...p,...updated});
      setBusy(false);
    }catch(err){
      setError(err.response?.data?.message || "No se pudo confirmar el cambio. Actualiza antes de reintentar.");
      setBusy(false);
    }
  }
  return <article className="cp-detail">
    <header className="quote-head"><div><small>{p.client} · {p.ref}</small><h2>{p.name}</h2></div>
      <button onClick={onClose}><FiX/>Volver al listado</button></header>
    <nav>
      <Link to="/admin/quotes" state={{quoteRef:p.ref}}><FiFileText/>Ver cotización</Link>
      {p.email && <Link to="/admin/crm" state={{alertEmail:p.email}}>Ficha del cliente <FiChevronRight/></Link>}
    </nav>
    {error && <p role="alert">{error}</p>}
    <ProjectFinance project={p} busy={busy} setBusy={setBusy} onChange={onChange}/>
    <ProjectWorkflow onDelivery={update=>onChange({...p,...update})} project={p} busy={busy} setBusy={setBusy} onSaved={updated=>{
      setStage(updated.stage);
      setProgress(updated.progress);
      onChange({...p,...updated});
    }}/>
    <div className="cp-panels">
      <form onSubmit={e=>save(e,"update")}>
        <h3>Planificación</h3>
        <label>Nombre del proyecto<input required name="name" defaultValue={p.name} maxLength={140}/></label>
        <div className="quote-fields">
          <label>Inicio<input type="date" name="starts" defaultValue={p.starts||""}/></label>
          <label>Entrega<input type="date" name="deadline" defaultValue={p.deadline||""}/></label>
        </div>
        <label>Estado<select value={stage} onChange={e=>setStage(e.target.value)}>{options.filter(o=>!p.workflow || progress===100 || o.key!=="done")}</select></label>
        {p.workflow?<p>Avance según tareas · {progress} %</p>:<label>Avance · {stage==="done"?100:progress} %
          <input type="range" min="0" max="100" value={stage==="done"?100:progress} disabled={stage==="done"}
            onChange={e=>setProgress(Number(e.target.value))}/></label>}
        <label>Nota de avance<textarea name="note" rows={2} maxLength={400}/></label>
        <button className="theme-btn-primary" disabled={busy}>{p.workflow?"Guardar planificación":"Guardar avance"}</button>
      </form>
      <div>
        {Number(p.balance)>0 && p.stage!=="cancelled" ?
          <form ref={paymentForm} onSubmit={e=>save(e,"payment")}>
            <h3>Registrar anticipo o pago</h3>
            <label>Monto recibido ({p.currency})<input name="amount" required type="number" min={p.currency==="UF"?0.01:1}
              step={p.currency==="UF"?0.01:1} max={p.balance}/></label>
            <label>Referencia del pago<input name="note" maxLength={400} placeholder="Ej. Anticipo por transferencia"/></label>
            <button disabled={busy}>Registrar pago</button>
          </form>:<strong>{Number(p.balance)===0?"Pago completo":"Proyecto cancelado"}</strong>}
        <h3>Actividad</h3>
        {p.events.map((ev,i)=><div key={i} className="cp-event">
          <small>{new Date(ev.at).toLocaleString("es-CL",{hourCycle:"h23",timeZone:"America/Santiago"})}</small>
          <strong>{ev.action==="invitation"?"Invitación enviada a "+ev.email:ev.action==="portal"?(ev.mode==="create"?"Enlace del portal creado":"Acceso al portal revocado"):ev.action==="cost"?(ev.kind==="time"?"Trabajo":"Gasto · "+ev.category)+" · "+formatMoney(ev.amount):ev.action==="voidCost"?"Costo anulado":ev.action==="report"?ev.kind+" enviado · "+ev.progress+" %":ev.action==="workflow"?ev.name+" · "+ev.completed+"/"+ev.count+" tareas · "+ev.progress+" %":ev.action==="created"?"Proyecto creado":ev.action==="payment"?"Pago recibido · "+money(ev.amount):stages[ev.stage]+" · "+ev.progress+" %"}</strong>
          {ev.action==="portal" && ev.mode==="create" && <small>{ev.visits||0} aperturas · {ev.downloads||0} descargas</small>}
          {ev.action==="report" && <><small>Para · {ev.email}</small><span>{ev.subject}</span><small>{ev.filename} · Versión {ev.revision}</small></>}
          {ev.action==="update" && <small>Inicio {date(ev.starts)} · Entrega {date(ev.deadline)}</small>}
          {ev.note && <p>{ev.note}</p>}
        </div>)}
      </div>
    </div>
  </article>;
}

export default function CommercialProjects(){
  const location=useLocation();
  const [selected,setSelected]=useState(location.state?.ref);
  const [rows,setRows]=useState(null);
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState("");
  const [version,setVersion]=useState(0);
  const [error,setError]=useState(false);
  useEffect(()=>setSelected(location.state?.ref),[location.key,location.state]);
  useEffect(()=>{
    let active=true;
    setRows(null);
    api.get(url,{params:selected?{ref:selected}:{summary:1}}).then(({data})=>{
      if(!active)return;
      if(selected && !data.some(p=>p.ref===selected))setSelected(null);
      else setRows(data);
    }).catch(()=>{if(active)setError(true)});
    return ()=>{active=false};
  },[version,selected]);
  function reload(){setError(false);setRows(null);setVersion(v=>v+1)}
  const project=rows?.find(p=>p.ref===selected);
  const visible=rows?.filter(p=>(!filter || p.stage===filter) &&
    [p.client,p.name,p.ref].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="quote cp">
    <header><small>CRM · Gestión privada</small><h1>Proyectos comerciales</h1></header>
    {error?<button onClick={reload}>No se pudo cargar · Reintentar</button>:!rows?<p>Cargando proyectos…</p>:
      project?<Details key={project.id} project={project} onClose={()=>setSelected(null)} onChange={next=>setRows(prev=>prev.map(row=>row.id===next.id?next:row))}/>:
      <article>
        <div className="quote-fields">
          <input aria-label="Buscar proyecto" type="search" placeholder="Proyecto, cliente o cotización" value={query} onChange={e=>setQuery(e.target.value)}/>
          <select aria-label="Filtrar proyectos" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Todos los estados</option>{options}</select>
        </div>
        {!rows.length?<p>Abre una cotización aceptada en el historial y selecciona «Convertir en proyecto».</p>:
          !visible.length?<p>Sin coincidencias.</p>:visible.map(p=><button className="cp-row" key={p.id} onClick={()=>setSelected(p.ref)}>
            <span>{p.name}<small>{p.client} · {p.ref}</small></span>
            <span>{stages[p.stage]} · {p.progress} %<progress max={100} value={p.progress}/></span>
            <span><FiCalendar/> {date(p.deadline)}<small>Saldo · {formatMoney(p.balance,p.currency)}</small></span>
          </button>)}
        <Link to="/admin/quotes" state={{openHistory:true}}>Abrir historial de cotizaciones <FiChevronRight/></Link>
      </article>}
  </section>;
}
