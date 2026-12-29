import {useLocation} from "react-router-dom";
import {useAuth} from "../../context/AuthContext";
import api from "../../api/axios";
import {readActivities} from "../../utils/activities";
import ActivityEditor,{ActivityEntry} from "./ActivityEditor";
import {useEffect,useState,useRef} from "react";
import {Link} from "react-router-dom";
import {FiArrowUpRight, FiCalendar, FiChevronLeft, FiChevronRight, FiList} from "react-icons/fi";
import {agendaMonth, commercialAgenda, filterAgenda} from "../../utils/commercialAgenda";

const labels = {today:"Hoy", late:"Atrasados", week:"Próximos 7 días", later:"Más adelante"};

export default function CommercialAgenda(props) {
  const {user}=useAuth();
  const account=user?.id || user?.email;
  const location=useLocation();
  const [rows,setRows]=useState(null);
  const [editing,edit]=useState(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [offline,setOffline]=useState(false);
  const [refresh,reload]=useState(0);
  const opened=useRef(null);
  const revision=useRef(0);
  const [legacy]=useState(()=>{try{return readActivities(account)}catch{return null}});
  const pending=legacy?.filter(a=>!rows?.some(r=>r.id===a.id)) || [];
  useEffect(()=>{
    if(!account || busy)return;
    let live=true;
    async function sync(){
      const request=++revision.current;
      try {
        const {data}=await api.get("/crm/activities",{timeout:10000});
        if(!Array.isArray(data))throw new Error();
        if(live && request===revision.current){setRows(data);setOffline(false)}
      } catch {if(live && request===revision.current)setOffline(true)}
    }
    sync();
    const timer=setInterval(sync,30000);
    window.addEventListener("focus",sync);
    return ()=>{live=false;clearInterval(timer);window.removeEventListener("focus",sync)};
  },[account,busy,refresh]);
  useEffect(()=>{
    if(!location.state?.activityId || opened.current===location.key || !rows)return;
    const row=rows.find(a=>a.id===location.state.activityId);
    if(row){
      opened.current=location.key;
      edit(row);
      requestAnimationFrame(()=>document.querySelector(".activity-form")?.scrollIntoView({block:"center"}));
    }
  },[location.key,location.state,rows]);
  const [query,setQuery]=useState("");
  const [type,setType]=useState("");
  const filtering=Boolean(query.trim() || type);
  const {filtered:groups,completed}=filterAgenda(
    commercialAgenda({...props,activities:rows || []}), {...props,rows,query,type}
  );
  const [selected,setSelected] = useState(() =>
    Object.keys(labels).find(key=>groups[key].length) || "today");
  const [expanded,setExpanded] = useState(false);
  const [calendar,setCalendar] = useState(false);
  const [day,setDay] = useState(props.today);
  const all = [ ...groups.late, ...groups.today, ...groups.week, ...groups.later ];
  function changeFilter(text,kind) {
    setQuery(text);
    setType(kind);
    setExpanded(false);
    setSelected(text.trim() || kind ? "all" : "today");
  }
  const events = calendar ? all.filter(event=>event.date===day) : selected==="all" ? all : groups[selected];
  function selectDay(date) {
    setDay(date);
    setExpanded(false);
  }
  async function importLocal(){
    setBusy(true);setError("");
    try {
      for(const row of pending){
        try {await api.post("/crm/activities",{...row,version:undefined},{timeout:10000})}
        catch(err){if(err.response?.status!==409)throw err}
      }
      window.dispatchEvent(new Event("crm-updated"));
    } catch {setError("Importación incompleta. Los originales siguen en este navegador.")}
    finally {setBusy(false)}
  }
  async function save(row) {
    if(busy)return;
    setBusy(true);
    try {
      const {data:item}=await api.post("/crm/activities",{...row,id:row.id||crypto.randomUUID()},{timeout:10000});
      const next=[item,...rows.filter(a=>a.id!==item.id)];
      setRows(next);
      changeFilter("","");
      selectDay(item.date);
      const updated=commercialAgenda({...props,activities:next});
      setSelected(Object.keys(updated).find(key=>
        updated[key].some(e=>e.activity?.id===item.id)) || "today");
      edit(null);setError("");
      window.dispatchEvent(new Event("crm-updated"));
    } catch(err) {
      setError(err.response?.status===409 ? "La actividad cambió en otra sesión. Cancela y vuelve a abrirla." :
        "No se pudo confirmar el guardado. Revisa la agenda antes de reintentar.");
    } finally {setBusy(false)}
  }
  const partial = !rows || !props.crm || !props.quotes;
  return <section className="priorities agenda">
    <header>
      <h2><FiCalendar/>Agenda comercial</h2>
      <small>Hora de Chile · {props.today.split("-").reverse().join("/")}</small>
    </header>
    <div className="agenda-switch" role="group" aria-label="Vista de agenda">
      <button aria-pressed={!calendar} onClick={()=>{setCalendar(false);setExpanded(false)}}><FiList/>Lista</button>
      <button aria-pressed={calendar} onClick={()=>{setCalendar(true);setExpanded(false)}}><FiCalendar/>Calendario</button>
      {account && rows && <button onClick={()=>edit({date:calendar?day:props.today})}>+ Nueva actividad</button>}
    </div>
    {offline ? <small role="alert">No se pudieron actualizar las actividades. <button onClick={()=>reload(n=>n+1)}>Reintentar</button></small>
      : !rows && <small>Cargando actividades…</small>}
    {!legacy && <small>No se pudo leer la copia de este navegador.</small>}
    {rows && pending.length>0 && <p><button disabled={busy} onClick={importLocal}>Importar actividades locales ({pending.length})</button>
      <small>Se copiarán a tu cuenta sin borrar los originales ni reemplazar las actividades ya sincronizadas.</small></p>}
    {editing && <ActivityEditor busy={busy} key={editing.id||"new"} row={editing} crm={props.crm} active={props.active} save={save} cancel={()=>{edit(null);setError("")}}/>}
    {error&&<small role="alert">{error}</small>}
    {(!props.crm || !props.quotes) && <small role="alert">Agenda incompleta. Pulsa Actualizar para volver a cargar los datos.</small>}
    <div className="agenda-search">
      <input type="search" aria-label="Buscar en la agenda" placeholder="Actividad, cliente, proyecto o referencia"
        value={query} onChange={e=>changeFilter(e.target.value,type)}/>
      <select aria-label="Tipo de actividad" value={type} onChange={e=>changeFilter(query,e.target.value)}>
        <option value="">Todos los tipos</option>
        {["Reunión","Llamada","Recordatorio","Seguimiento","Entrega","Cotización"].map(t=><option key={t}>{t}</option>)}
      </select>
      {filtering && <button onClick={()=>changeFilter("","")}>Limpiar</button>}
    </div>
    {filtering && <small aria-live="polite">Todas las fechas · {all.length} pendientes · {completed.length} completadas</small>}
    <div className={calendar ? "agenda-split" : ""}>
    {calendar ? <Month day={day} today={props.today} events={all} selectDay={selectDay}/> :
    <div className="priority-filters" role="group" aria-label="Fechas de la agenda">
      {filtering && <button aria-pressed={selected==="all"} onClick={()=>{setSelected("all");setExpanded(false)}}>Todas · {all.length}</button>}
      {Object.entries(labels).map(([key,label])=>
        <button key={key} aria-pressed={key===selected}
          onClick={()=>{setSelected(key);setExpanded(false)}}>
          {label} · {groups[key].length}
        </button>)}
    </div>}
    <div className="agenda-detail">
    {calendar && <h3 aria-live="polite">{day.split("-").reverse().join("/")} · {events.length} {events.length===1?"actividad":"actividades"}</h3>}
    {!events.length && !partial && <small>Sin actividades para estas fechas.</small>}
    {events.slice(0,expanded ? events.length : 4).map(event=>event.activity ? <ActivityEntry key={event.key} row={event.activity} edit={edit}/> :
      <Link className="agenda-event" key={event.key} to={event.to} state={event.state}>
        <time dateTime={event.date} className={event.date<props.today?"negative":""}>
          {event.date.split("-").reverse().join("/")}
          {event.time && <b>{event.time}</b>}
        </time>
        <div><b>{event.title}</b><small>{event.detail}</small></div>
        <FiArrowUpRight/>
      </Link>)}
    {events.length>4 && <button aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
      {expanded?"Ver menos":"Ver todas ("+events.length+")"}
    </button>}
    </div>
    </div>
    {completed.length>0&&<details><summary>Actividades completadas · {completed.length}</summary>
      {completed.map(a=><ActivityEntry key={a.id} row={a} edit={edit}/>)}
    </details>}
  </section>;
}

function Month({day,today,events,selectDay}) {
  const month = agendaMonth(day);
  const counts = new Map();
  for (const event of events) counts.set(event.date,(counts.get(event.date) || 0)+1);
  function move(offset) {
    const next = agendaMonth(day,offset);
    selectDay(next.days.find(date=>counts.has(date)) || next.days[0]);
  }
  return <div className="agenda-month">
    <header>
      <b aria-live="polite">{month.label}</b>
      <div className="agenda-nav">
        <button aria-label="Mes anterior" onClick={()=>move(-1)}><FiChevronLeft/></button>
        <button onClick={()=>selectDay(today)}>Hoy</button>
        <button aria-label="Mes siguiente" onClick={()=>move(1)}><FiChevronRight/></button>
      </div>
    </header>
    <div className="agenda-days">
      {["Lu","Ma","Mi","Ju","Vi","Sá","Do"].map(d=><small key={d}>{d}</small>)}
      {month.days.map((date,i)=>{
        const count = counts.get(date) || 0;
        return <button key={date} style={i===0?{gridColumnStart:month.column}:undefined}
          aria-label={date.split("-").reverse().join("/")+" · "+count+(count===1?" actividad":" actividades")}
          aria-current={date===today?"date":undefined} aria-pressed={date===day}
          onClick={()=>selectDay(date)}>
          {i+1}{count>0 && <em>{count}</em>}
        </button>;
      })}
    </div>
  </div>;
}
