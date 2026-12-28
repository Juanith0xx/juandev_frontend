import {useState} from "react";
import {Link} from "react-router-dom";
import {FiArrowUpRight, FiCalendar} from "react-icons/fi";
import {commercialAgenda} from "../../utils/commercialAgenda";

const labels = {today:"Hoy", late:"Atrasados", week:"Próximos 7 días", later:"Más adelante"};

export default function CommercialAgenda(props) {
  const groups = commercialAgenda(props);
  const [selected,setSelected] = useState(() =>
    Object.keys(labels).find(key=>groups[key].length) || "today");
  const [expanded,setExpanded] = useState(false);
  const events = groups[selected];
  const partial = !props.crm || !props.quotes;
  return <section className="priorities agenda">
    <header>
      <h2><FiCalendar/>Agenda comercial</h2>
      <small>Hora de Chile · {props.today.split("-").reverse().join("/")}</small>
    </header>
    <div className="priority-filters" role="group" aria-label="Fechas de la agenda">
      {Object.entries(labels).map(([key,label])=>
        <button key={key} aria-pressed={key===selected}
          onClick={()=>{setSelected(key);setExpanded(false)}}>
          {label} · {groups[key].length}
        </button>)}
    </div>
    {partial && <small role="alert">Agenda incompleta. Pulsa Actualizar para volver a cargar los datos.</small>}
    {!events.length && !partial && <small>Sin actividades para estas fechas.</small>}
    {events.slice(0,expanded ? events.length : 4).map(event=>
      <Link className="agenda-event" key={event.key} to={event.to} state={event.state}>
        <time dateTime={event.date} className={selected==="late"?"negative":""}>
          {event.date.split("-").reverse().join("/")}
          {event.time && <b>{event.time}</b>}
        </time>
        <div><b>{event.title}</b><small>{event.detail}</small></div>
        <FiArrowUpRight/>
      </Link>)}
    {events.length>4 && <button aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
      {expanded?"Ver menos":"Ver todas ("+events.length+")"}
    </button>}
  </section>;
}
