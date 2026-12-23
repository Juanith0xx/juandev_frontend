import {useEffect,useRef,useState} from "react";
import {Link,useLocation} from "react-router-dom";
import {FiColumns,FiList,FiEdit2,FiUsers,FiMail,FiPlus,FiX,FiChevronRight,FiCalendar,FiFileText} from "react-icons/fi";
import {FaWhatsapp} from "react-icons/fa";
import api from "../../api/axios";
import {formatMoney} from "../../utils/formatMoney";
import "../../styles/quotes.css";
import "../../styles/crm.css";

const stages={NEW:"Prospecto",CONTACTED:"Contactado",MEETING:"Reunión",QUOTATION:"Cotización",WON:"Cliente",LOST:"Perdido"};
const labels={accepted:"Aceptada",draft:"Borrador",rejected:"Rechazada",sent:"Enviada",expired:"Vencida"};
const options=Object.entries(stages).map(([key,label])=><option key={key} value={key}>{label}</option>);
const fields=[
  ["name","Nombre y apellido",150],["company","Empresa",200],["email","Correo",255,"email"],
  ["phone","Teléfono con código de país",50,"tel"],["rut","RUT",20],["website","Sitio web",300,"url"],
  ["service","Servicio de interés",120],["source","Origen",80]
];
const normalize=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function money(quotes){
  return ["UF","CLP"].map(currency=>{
    const factor=currency==="UF"?100:1;
    const sum=quotes.filter(q=>q.currency===currency).reduce((n,q)=>n+Math.round(Number(q.total)*factor),0);
    return formatMoney(sum/factor,currency);
  }).join(" · ");
}

const dateLabel=value=>value ? value.split("-").reverse().join("/") : "Sin agendar";
const shortDate=value=>new Date(value).toLocaleDateString("es-CL",{timeZone:"America/Santiago"});
function Followup({date,hour}){
  const today=chileDate.format(new Date());
  return <span className="crm-date">{dateLabel(date)}{date && hour && " · "+hour}
    {date && date<=today && <small>{date===today?"Hoy":"Atrasado"}</small>}
  </span>;
}
function Alerts({row}){
  return <>
    {row.meeting && <small className="crm-meeting">Reunión · {row.meeting}</small>}
    {row.expired>0 && <small className="crm-expired">{row.expired===1?"1 cotización vencida":row.expired+" cotizaciones vencidas"}</small>}
  </>;
}
function ContactRow({row,onOpen}) {
  const last=row.quotes[0];
  return <button className="crm-row" onClick={onOpen}>
    <span className="crm-identity"><span aria-hidden="true" className="crm-avatar">{row.name.trim().split(/\s+/).slice(0,2).map(v=>v[0]).join("").toUpperCase()}</span>
      <span><strong>{row.name}</strong><small>{row.email}</small>{row.phone && <small>{row.phone}</small>}</span>
    </span>
    <span><b className="crm-stage">{stages[row.status]}</b><small>{row.company || row.source}</small></span>
    <span><strong>{last ? formatMoney(last.total,last.currency)+" · "+labels[last.status] : "Sin cotizaciones"}</strong>
      <small>{last?.service || row.service || "Sin servicio registrado"}</small>
      {last && <small>{last.ref} · {shortDate(last.created_at)}</small>}</span>
    <span><small className="crm-mobile">Seguimiento</small><Followup date={row.followup} hour={row.followupTime}/><Alerts row={row}/></span><FiChevronRight/>
  </button>;
}

const timeOptions = count => Array.from({length:count},(_,i)=>{
  const value=String(i).padStart(2,"0");
  return <option key={value} value={value}>{value}</option>;
});
const hours=timeOptions(24);
const minutes=timeOptions(60);

function FollowupTime({initial=""}){
  const [time,setTime]=useState(initial || "");
  const [hour,minute]=time.split(":");
  return <div className="crm-time" role="group" aria-label="Hora de Chile">
    <span>Hora de Chile · 24 h (opcional)</span>
    <div>
      <select aria-label="Hora" value={hour} onChange={e=>setTime(e.target.value ? e.target.value+":"+(minute || "00") : "")}>
        <option value="">HH</option>{hours}
      </select>
      <span aria-hidden="true">:</span>
      <select aria-label="Minutos" value={minute || ""} disabled={!hour} onChange={e=>setTime(hour+":"+e.target.value)}>
        <option disabled value="">MM</option>{minutes}
      </select>
      <input type="hidden" name="followupTime" value={time}/>
    </div>
  </div>;
}

function Profile({row,rows,onClose,onSaved}){
  const dialog=useRef(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{dialog.current.showModal()},[]);
  const [finishing,setFinishing]=useState(false);
  const [result,setResult]=useState("");
  const [scheduled,setScheduled]=useState(row.followup || "");
  async function complete(){
    setBusy(true);
    try {
      const {email,followup,followupTime,task,channel}=row;
      await api.post("/crm/complete",{email,followup,followupTime,task,channel,result});
      window.dispatchEvent(new Event("crm-updated"));
      onSaved();
    } catch(err){
      setError(err.response?.status===409?"El seguimiento cambió. Actualiza la ficha.":"No se pudo completar el seguimiento.");
      setBusy(false);
    }
  }
  const edit=Boolean(row.email);
  const [editing,setEditing]=useState(!edit);
  const phone=(row.phone||"").replace(/\D/g,"");
  const quotes=row.quotes||[];
  async function save(e){
    e.preventDefault();
    if(!editing) return;
    const data=Object.fromEntries(new FormData(e.currentTarget));
    if(!edit && rows.some(r=>r.email===data.email.trim().toLowerCase())) return setError("Ya existe una ficha con este correo. Búscala para editarla.");
    setBusy(true);
    try {
      await api.put("/crm",{...data,edit});
      window.dispatchEvent(new Event("crm-updated"));
      onSaved();
    } catch(err){
      setError(err.response?.status===409?"Este correo ya está registrado.":"No se pudo guardar. Revisa los datos y la conexión.");
      setBusy(false);
    }
  }
  return <dialog ref={dialog} className="quote-catalog crm-dialog" aria-labelledby="crm-title" onClose={onClose}>
    <form className="quote crm" onSubmit={save}>
      <header className="quote-head"><h2 id="crm-title">{editing?(edit?"Editar contacto":"Nuevo contacto"):row.name}</h2>
        <button type="button" onClick={onClose}><FiX/>Cerrar</button></header>
      {!editing && <>
      <nav className="crm-links">
        <button type="button" onClick={()=>setEditing(true)}><FiEdit2/>Editar contacto</button>
        <a href={"mailto:"+encodeURIComponent(row.email).replace("%40","@")}><FiMail/>Correo</a>
        {phone.length>=8 && <a href={"https://wa.me/"+(phone.length===9?"56":"")+phone} target="_blank" rel="noreferrer"><FaWhatsapp/>WhatsApp</a>}
        <Link to="/admin/quotes" state={{contact:{name:row.company||row.name,email:row.email,phone:row.phone}}}><FiFileText/>Nueva cotización</Link>
      </nav>
      <div className="crm-info">
        <section><h3>Contacto</h3><p>{row.email}</p><p>{row.phone || "Teléfono sin registrar"}</p>
          {row.company && <p>{row.company}</p>}{row.rut && <p>RUT {row.rut}</p>}
          {row.website && <a href={row.website} target="_blank" rel="noreferrer">{row.website}</a>}
        </section>
        <section><h3>Seguimiento comercial</h3>
          <p><b className="crm-stage">{stages[row.status]}</b> · Origen: {row.source}</p>
          <p>{row.channel || "Próximo contacto"} · <Followup date={row.followup} hour={row.followupTime}/></p>
          {row.task && <p>{row.task}</p>}
          <Alerts row={row}/>
          {row.service && <p>{row.service}</p>}
        </section>
      </div>
      <div className="crm-links">
        <button type="button" onClick={()=>{setEditing(true);setFinishing(false)}}><FiCalendar/>{row.followup?"Reprogramar":"Agendar seguimiento"}</button>
        {row.followup && !finishing && <button type="button" onClick={()=>setFinishing(true)}>Completar seguimiento</button>}
      </div>
      {finishing && <>
        <label>Resultado del contacto<textarea value={result} maxLength={500} onChange={e=>setResult(e.target.value)} rows={2}/></label>
        <div className="crm-links"><button type="button" onClick={()=>setFinishing(false)}>Cancelar</button>
        <button type="button" disabled={busy} onClick={complete}>Confirmar cierre</button></div>
        {error && <p role="alert">{error}</p>}
      </>}
      </>}
      {editing && <>
      <div className="quote-fields">
        {fields.map(([key,label,max,type])=><label key={key}>{label}
          <input name={key} type={type||"text"} required={["email","name","source"].includes(key)}
            readOnly={edit && key==="email"} maxLength={max} defaultValue={row[key]||""}
            placeholder={key==="website"?"https://":undefined}/>
        </label>)}
        <label>Estado comercial<select name="status" defaultValue={row.status}>{options}</select></label>
        <label>Próximo seguimiento<input type="date" name="followup" value={scheduled} onChange={e=>setScheduled(e.target.value)}/></label>
        {scheduled && <>
          <FollowupTime initial={row.followupTime}/>
          <label>Canal<select name="channel" defaultValue={row.channel || "Llamada"}>
            {["Llamada","WhatsApp","Correo","Reunión","Otro"].map(c=><option key={c}>{c}</option>)}
          </select></label>
        </>}
      </div>
      {scheduled && <label>Recordatorio<input name="task" maxLength={240} placeholder="Ej. Confirmar recepción de la propuesta" defaultValue={row.task}/></label>}

      <label>Notas internas<textarea rows={3} name="notes" maxLength={4000} defaultValue={row.notes}/></label>
      {error && <p role="alert">{error}</p>}
      <button className="theme-btn-primary" disabled={busy}>{busy?"Guardando…":"Guardar contacto"}</button>
      {edit && <button type="button" onClick={()=>{setScheduled(row.followup || "");setError("");setEditing(false)}}>Cancelar edición</button>}
      </>}
      {!editing && <>
        {row.activities?.length>0 && <section className="crm-notes"><h3>Seguimientos completados</h3>
          {row.activities.map(a=><div key={a.date}><strong>{a.channel || "Contacto"} · {new Date(a.date).toLocaleString("es-CL",{timeZone:"America/Santiago",hourCycle:"h23"})}</strong>
          <p>{a.task}</p><p>{a.result}</p></div>)}</section>}
        <h2>Cotizaciones ({quotes.length})</h2>
        <div className="crm-totals">
          <div>Cotizado · sin borradores<strong>{money(quotes.filter(q=>q.status!=="draft"))}</strong></div>
          <div>Aceptado<strong>{money(quotes.filter(q=>q.status==="accepted"))}</strong></div>
        </div>
        {quotes.map(q=><Link className="crm-line" key={q.ref} to="/admin/quotes" state={{quoteRef:q.ref}}>
          <span><strong>{q.service || q.ref}</strong>
            <small>{q.ref} · {shortDate(q.created_at)}{q.deadline && " · Vigencia hasta el "+q.deadline}</small></span>
          <span>{labels[q.status]} · <strong>{formatMoney(q.total,q.currency)}</strong></span><FiChevronRight/></Link>)}
        {!quotes.length && <p>Sin cotizaciones asociadas.</p>}
        <section className="crm-notes"><h3>Notas internas</h3><p>{row.notes || "Sin notas registradas."}</p></section>
        {!!row.requests.length && <h2>Consultas del portafolio</h2>}
        {row.requests.map((r,i)=><div key={i}><strong>{r.service} · {new Date(r.date).toLocaleDateString("es-CL")}</strong><p>{r.message}</p></div>)}
      </>}
    </form>
  </dialog>;
}

const chileDate=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Santiago"});
function activity(updated){
  const days=Math.round((Date.parse(chileDate.format(new Date()))-Date.parse(chileDate.format(new Date(updated))))/86400000);
  if(days<=0) return "Actividad hoy";
  return days===1?"1 día sin actividad":days+" días sin actividad";
}

function Kanban({rows,onOpen,onMove,busy}){
  const drag=useRef(null);
  const board=useRef(null);
  const [target,setTarget]=useState("");
  async function transfer(row,key){
    if(await onMove(row,key)){
      const lane=board.current?.querySelector('[data-stage="'+key+'"]');
      lane?.scrollIntoView({block:"nearest",inline:"nearest"});
    }
  }
  function clear(){
    drag.current=null;
    setTarget("");
  }
  function hover(e,key){
    if(!drag.current || busy) return;
    e.preventDefault();
    e.dataTransfer.dropEffect="move";
    setTarget(key);
    const bounds=board.current.getBoundingClientRect();
    if(e.clientX>bounds.right-45) board.current.scrollLeft+=30;
    if(e.clientX<bounds.left+45) board.current.scrollLeft-=30;
  }
  return <>
    <p className="kb-hint">Arrastra una tarjeta o elige su etapa. Los totales suman la última cotización de cada contacto, incluidos los borradores.</p>
    <div className="kb-board" ref={board} tabIndex={0} role="region" aria-label="Embudo comercial">
      {Object.entries(stages).map(([key,label])=>{
        const group=rows.filter(r=>r.status===key);
        return <section key={key} data-stage={key} className={"kb-lane"+(target===key?" kb-over":"")}
          onDragOver={e=>hover(e,key)} onDrop={e=>{
            e.preventDefault();
            const row=drag.current;
            clear();
            if(row) transfer(row,key);
          }}>
          <header><h3>{key==="WON"?"Ganado":label}<span>{group.length}</span></h3>
            <p>{money(group.flatMap(r=>r.quotes.slice(0,1)))}</p>
          </header>
          {!group.length && <p className="kb-empty">Sin contactos</p>}
          {group.map(row=>{
            const last=row.quotes[0];
            const phone=(row.phone||"").replace(/\D/g,"");
            return <article key={row.email} draggable={!busy}
              onDragStart={e=>{drag.current=row;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain","CRM")}}
              onDragEnd={clear}>
              <button type="button" className="kb-open" onClick={()=>onOpen(row)}>
                <strong>{row.name} <FiChevronRight/></strong>
                <small>{row.company || row.email}</small>
              </button>
              <p>{last?.service || row.service || "Servicio por definir"}</p>
              {last && <div className="kb-price"><strong>{formatMoney(last.total,last.currency)}</strong> {labels[last.status]}</div>}
              <div className="kb-follow"><FiCalendar/><Followup date={row.followup} hour={row.followupTime}/></div>
              <Alerts row={row}/>
              <small>{activity(row.updated)}</small>
              <footer>
                <select value={row.status} aria-label={"Etapa de "+row.name} disabled={busy}
                  onChange={e=>transfer(row,e.target.value)}>{options}</select>
                <a draggable={false} href={"mailto:"+encodeURIComponent(row.email).replace("%40","@")} aria-label={"Correo de "+row.name}><FiMail/></a>
                {phone.length>=8 && <a draggable={false} href={"https://wa.me/"+(phone.length===9?"56":"")+phone} target="_blank" rel="noreferrer" aria-label={"WhatsApp de "+row.name}><FaWhatsapp/></a>}
              </footer>
            </article>;
          })}
        </section>;
      })}
    </div>
  </>;
}

export default function CrmPage(){
  const [board,setBoard]=useState(()=>localStorage.getItem("crmView")==="board");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  function view(next){
    setBoard(next);
    setStage("");
    localStorage.setItem("crmView",next?"board":"list");
  }
  async function move(row,status){
    if(busy || row.status===status) return;
    setBusy(true);
    setNotice("Guardando etapa…");
    try{
      const {data}=await api.patch("/crm/stage",{email:row.email,status});
      setRows(prev=>prev.map(r=>r.email===row.email?{...r,status,updated:data.updated}:r));
      setNotice(row.name+" · "+stages[status]);
      setStage("");
      return true;
    }catch{setNotice("No se pudo cambiar la etapa. Vuelve a intentarlo.")}
    finally{setBusy(false)}
  }
  const [rows,setRows]=useState([]);
  const [active,setActive]=useState(null);
  const location=useLocation();
  const opened=useRef(null);
  useEffect(()=>{
    const email=location.state?.alertEmail;
    if(!email || opened.current===location.key) return;
    const contact=rows.find(row=>row.email===email);
    if(contact){opened.current=location.key;setActive(contact)}
  },[location,rows]);
  const [query,setQuery]=useState("");
  const [stage,setStage]=useState("");
  const [state,setState]=useState("loading");
  const [dueOnly,setDueOnly]=useState(false);
  const [expiredOnly,setExpiredOnly]=useState(false);
  const expired=rows.reduce((sum,r)=>sum+(r.expired||0),0);
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let live=true;
    api.get("/crm").then(({data})=>{if(live){setRows(data);setState("ready")}})
      .catch(()=>{if(live)setState("error")});
    return ()=>{live=false};
  },[refresh]);
  useEffect(()=>{
    if(active || busy) return;
    const sync=()=>{if(!document.hidden) setRefresh(n=>n+1)};
    window.addEventListener("focus",sync);
    const timer=setInterval(sync,60000);
    return ()=>{window.removeEventListener("focus",sync);clearInterval(timer)};
  },[active,busy]);
  const today=chileDate.format(new Date());
  const due=rows.filter(r=>r.followup && r.followup<=today);
  const visible=(dueOnly?due:rows).filter(r=>(!expiredOnly || r.expired>0) && (!stage || r.status===stage) &&
    normalize([r.name,r.company,r.phone,r.rut,r.email,r.service,r.source,...r.quotes.flatMap(q=>[q.ref,q.service])].join(" ")).includes(normalize(query.trim())));
  function reload(){setState("loading");setRefresh(n=>n+1)}
  return <section className="quote crm">
    <header className="quote-head"><div><p>CRM · Gestión comercial</p><h1>Clientes y prospectos</h1></div>
      <button disabled={state!=="ready"} onClick={()=>setActive({source:"Manual",status:"NEW"})}><FiPlus/>Nuevo contacto</button></header>
    {state==="ready" && <div className="crm-metrics">
      <div><FiUsers/>Contactos<strong>{rows.length}</strong></div>
      <div><FiFileText/>Pendientes de respuesta<strong>{rows.flatMap(r=>r.quotes).filter(q=>q.status==="sent").length}</strong></div>
      <div><FiCalendar/>Con seguimiento<strong>{rows.filter(r=>r.followup).length}</strong></div>
    </div>}
    <fieldset className="crm-directory">
      {(due.length>0 || dueOnly) && <button className="crm-alert" aria-pressed={dueOnly} onClick={()=>{
        setQuery("");setStage("");setExpiredOnly(false);setDueOnly(!dueOnly);
      }}><FiCalendar/>{dueOnly?"Mostrar todos los contactos":"Seguimientos de hoy y atrasados · "+due.length}</button>}
      {(expired>0 || expiredOnly) && <button className="crm-alert" aria-pressed={expiredOnly} onClick={()=>{
        setQuery("");setStage("");setDueOnly(false);setExpiredOnly(!expiredOnly);
      }}><FiCalendar/>{expiredOnly ? "Mostrar todos los contactos" : expired===1 ? "Revisar 1 cotización vencida" : "Revisar "+expired+" cotizaciones vencidas"}</button>}
      <div className="crm-view" role="group" aria-label="Vista del CRM">
        <button aria-pressed={!board} onClick={()=>view(false)}><FiList/>Lista</button>
        <button aria-pressed={board} onClick={()=>view(true)}><FiColumns/>Kanban</button>
      </div>
      <div className="crm-tools"><input type="search" aria-label="Buscar contactos" placeholder="Nombre, empresa, correo o servicio" value={query} onChange={e=>setQuery(e.target.value)}/>
        <select aria-label="Filtrar por estado" value={stage} onChange={e=>setStage(e.target.value)}><option value="">Todos los estados</option>{options}</select></div>
      {state==="error"?<button onClick={reload}>Error al cargar · Reintentar</button>:state==="loading"?<p>Cargando contactos…</p>:<>
        <p>{visible.length} de {rows.length} {rows.length===1?"contacto":"contactos"}</p>
        <p role="status">{notice}</p>
        {board ? <Kanban rows={visible} onOpen={r=>{if(!busy)setActive(r)}} onMove={move} busy={busy}/> : !visible.length ? <p>No hay contactos para mostrar.</p> : <>
          <div className="crm-columns"><span>Contacto</span><span>Etapa comercial</span><span>Última cotización</span><span>Seguimiento</span></div>
          {visible.map(r=><ContactRow key={r.email} row={r} onOpen={()=>setActive(r)}/>)}
        </>}
      </>}
    </fieldset>
    {active && <Profile row={active} rows={rows} onClose={()=>setActive(null)}
      onSaved={()=>{setActive(null);setExpiredOnly(false);setQuery("");setStage("");reload()}}/>}
  </section>
}
