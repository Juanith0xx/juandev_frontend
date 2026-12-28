import {useState} from "react";
import {Link} from "react-router-dom";
import {FiArrowUpRight, FiFlag} from "react-icons/fi";
import {projectPriorities} from "../../utils/projectPriorities";
import {formatMoney} from "../../utils/formatMoney";

const filters = [
  ["Todas", () => true],
  ["Atrasadas", row => row.delivery === "late"],
  ["Hoy y próximos 7 días", row => row.delivery === "soon"],
  ["Por cobrar", row => row.collection],
  ["Margen bajo", row => row.lowMargin],
];

export default function ProjectPriorities({summary, projects}) {
  const [filter, setFilter] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const rows = projectPriorities(summary, projects);
  const visible = rows.filter(filters[filter][1]);
  if (!rows.length) return null;
  return <section className="priorities">
    <header>
      <h2><FiFlag/>Prioridades de proyectos · {rows.length}</h2>
      <small>Situación actual · Todos los períodos</small>
    </header>
    <div className="priority-filters" role="group" aria-label="Filtrar prioridades">
      {filters.map(([label, matches], index) =>
        <button key={label} aria-pressed={filter===index}
          onClick={()=>{setFilter(index);setExpanded(false)}}>
          {label} · {rows.filter(matches).length}
        </button>)}
    </div>
    {!visible.length && <small>Sin proyectos en esta categoría.</small>}
    {visible.slice(0, expanded ? visible.length : 3).map(({project:p, delivery, days, lowMargin, collection}) =>
      <Link key={p.id} className="priority-link" to="/admin/commercial-projects" state={{ref:p.ref}}>
        <div><b>{p.name}</b><small>{p.client} · {p.ref}</small></div>
        <div className="priority-labels">
          {delivery && <span className={days<0?"negative":""}>
            {days<0?"Entrega atrasada":days===0?"Entrega hoy":"Próxima entrega"} · {p.deadline.split("-").reverse().join("/")}
          </span>}
          {lowMargin && <span className="negative">Margen bajo · {p.margin.toLocaleString("es-CL",{style:"percent",maximumFractionDigits:2})}</span>}
          {collection && <span>Finalizado · {formatMoney(p.balance,p.currency)} por cobrar</span>}
        </div>
        <FiArrowUpRight/>
      </Link>)}
    {visible.length>3 && <button className="priority-more" aria-expanded={expanded}
      onClick={()=>setExpanded(!expanded)}>{expanded?"Ver menos":"Ver todos ("+visible.length+")"}</button>}
  </section>;
}
