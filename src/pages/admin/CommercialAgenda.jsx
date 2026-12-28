import {useLocation} from "react-router-dom";
import {useAuth} from "../../context/AuthContext";
import {activityKey,readActivities} from "../../utils/activities";
import ActivityEditor,{ActivityEntry} from "./ActivityEditor";
import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {FiArrowUpRight, FiCalendar, FiChevronLeft, FiChevronRight, FiList} from "react-icons/fi";
import {agendaMonth, commercialAgenda} from "../../utils/commercialAgenda";

const labels = {today:"Hoy", late:"Atrasados", week:"Próximos 7 días", later:"Más adelante"};

export default function CommercialAgenda(props) {
  const {user}=useAuth();
  const account=user?.id || user?.email;
  const location=useLocation();
  const [rows,setRows]=useState(()=>{try{return readActivities(account)}catch{return null}});
  const [editing,edit]=useState(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    function sync(){
      try {setRows(readActivities(account))} catch {setRows(null)}
    }
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[account]);
  useEffect(()=>{
    if(!location.state?.activityId)return;
    try {
      const row=readActivities(account).find(a=>a.id===location.state.activityId);
      if(row){edit(row);requestAnimationFrame(()=>document.querySelector(".activity-form")?.scrollIntoView({block:"center"}))}
    } catch {setRows(null)}
  },[location.key,location.state,account]);
  const groups = commercialAgenda({...props,activities:rows || []});
  const [selected,setSelected] = useState(() =>
    Object.keys(labels).find(key=>groups[key].length) || "today");
  const [expanded,setExpanded] = useState(false);
  const [calendar,setCalendar] = useState(false);
  const [day,setDay] = useState(props.today);
  const all = Object.values(groups).flat();
  const events = calendar ? all.filter(event=>event.date===day) : groups[selected];
  function selectDay(date) {
    setDay(date);
    setExpanded(false);
  }
  function save(row) {
    try {
      const latest=readActivities(account);
      if(row.id && latest.find(a=>a.id===row.id)?.version!==row.version){
        setError("La actividad cambió en otra pestaña. Cierra y vuelve a abrirla.");return;
      }
      const item={...row,id:row.id||crypto.randomUUID(),version:crypto.randomUUID()};
      const next=[item,...latest.filter(a=>a.id!==item.id)];
      localStorage.setItem(activityKey(account),JSON.stringify(next));
      setRows(next);
      selectDay(item.date);
      const updated=commercialAgenda({...props,activities:next});
      setSelected(Object.keys(updated).find(key=>
        updated[key].some(e=>e.activity?.id===item.id)) || "today");
      edit(null);setError("");
      window.dispatchEvent(new Event("crm-updated"));
    } catch {setError("No se pudo guardar. Revisa el almacenamiento del navegador.")}
  }
  const partial = !props.crm || !props.quotes;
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
    {(!rows||!account)&&<small role="alert">Almacenamiento de actividades no disponible.</small>}
    {editing && <ActivityEditor key={editing.id||"new"} row={editing} crm={props.crm} active={props.active} save={save} cancel={()=>{edit(null);setError("")}}/>}
    {error&&<small role="alert">{error}</small>}
    {partial && <small role="alert">Agenda incompleta. Pulsa Actualizar para volver a cargar los datos.</small>}
    <div className={calendar ? "agenda-split" : ""}>
    {calendar ? <Month day={day} today={props.today} events={all} selectDay={selectDay}/> :
    <div className="priority-filters" role="group" aria-label="Fechas de la agenda">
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
    {rows?.some(a=>a.done)&&<details><summary>Actividades completadas · {rows.filter(a=>a.done).length}</summary>
      {rows.filter(a=>a.done).map(a=><ActivityEntry key={a.id} row={a} edit={edit}/>)}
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
