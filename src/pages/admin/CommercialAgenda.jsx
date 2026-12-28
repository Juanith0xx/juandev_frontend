import {useState} from "react";
import {Link} from "react-router-dom";
import {FiArrowUpRight, FiCalendar, FiChevronLeft, FiChevronRight, FiList} from "react-icons/fi";
import {agendaMonth, commercialAgenda} from "../../utils/commercialAgenda";

const labels = {today:"Hoy", late:"Atrasados", week:"Próximos 7 días", later:"Más adelante"};

export default function CommercialAgenda(props) {
  const groups = commercialAgenda(props);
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
  const partial = !props.crm || !props.quotes;
  return <section className="priorities agenda">
    <header>
      <h2><FiCalendar/>Agenda comercial</h2>
      <small>Hora de Chile · {props.today.split("-").reverse().join("/")}</small>
    </header>
    <div className="agenda-switch" role="group" aria-label="Vista de agenda">
      <button aria-pressed={!calendar} onClick={()=>{setCalendar(false);setExpanded(false)}}><FiList/>Lista</button>
      <button aria-pressed={calendar} onClick={()=>{setCalendar(true);setExpanded(false)}}><FiCalendar/>Calendario</button>
    </div>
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
    {events.slice(0,expanded ? events.length : 4).map(event=>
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
