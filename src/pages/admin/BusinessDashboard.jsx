import ProjectPriorities from "./ProjectPriorities";
import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {FiDownload,FiBriefcase,FiGrid,FiActivity,FiArrowUpRight,FiCalendar,FiClock,FiDollarSign,FiRefreshCw,FiTrendingUp,FiUsers} from "react-icons/fi";
import {commercialAnalytics, loadQuotes} from "../../utils/commercialAnalytics";
import DashboardPage from "./DashboardPage";
import api from "../../api/axios";
import {businessSummary, monthlyCsv} from "../../utils/businessSummary";
import {formatMoney} from "../../utils/formatMoney";
import "../../styles/business.css";

const scale = new Intl.NumberFormat("es-CL", {notation:"compact",maximumFractionDigits:1});
const amount=n=>formatMoney(n);
const percentWidth=n=>Math.max(0,Math.min(100,100*n))+"%";
const percent=n=>n==null?"—":n.toLocaleString("es-CL",{style:"percent",maximumFractionDigits:1});
const date=d=>d?d.split("-").reverse().join("/"):"Sin fecha";
const link="/admin/commercial-projects";

function Commercial(){
  const [period,setPeriod]=useState(6);
  const [data,setData]=useState(null);
  const [version,reload]=useState(0);
  useEffect(()=>{
    let live=true;
    const controller = new AbortController();
    const paths = ["/commercial-projects?summary=1","/quote-catalog/uf","/crm"];
    const history = loadQuotes((offset,signal) =>
      api.get("/quotes/history",{params:{offset},signal}).then(r=>r.data), controller.signal);
    Promise.all([...paths.map(path=>api.get(path).then(r=>r.data)),history].map(p=>p.catch(()=>null)))
      .then(([projects,uf,crm,quotes])=>{
        if(live)setData({projects,uf,crm,quotes});
      });
    return ()=>{live=false;controller.abort()};
  },[version]);
  const refresh=()=>{setData(null);reload(v=>v+1)};
  if(!data)return <p role="status">Cargando actividad comercial…</p>;
  const {projects,uf,crm,quotes}=data;
  if(!projects)return <button onClick={refresh}>No se pudieron cargar los proyectos. Reintentar</button>;
  const f=businessSummary(projects,uf,period);
  const due=crm?.filter(c=>c.followup&&c.followup<=f.today).sort((a,b)=>(a.followup+a.followupTime).localeCompare(b.followup+b.followupTime));
  const max=Math.max(1,...f.months.flatMap(m=>[m.income,m.expenses+m.labor]));
  return <>
    <header>
      <h1>Comercial y finanzas</h1>
      <div className="biz-controls">
        <select aria-label="Período de movimientos" value={period} onChange={e=>setPeriod(Number(e.target.value))}>
          <option value="1">Este mes</option>{[3,6,12].map(n=><option key={n} value={n}>Últimos {n} meses</option>)}
        </select>
        <button onClick={refresh} aria-label="Actualizar datos"><FiRefreshCw/> Actualizar</button>
      </div>
    </header>
    <small>{f.rate?"1 UF ≈ $"+f.rate.toLocaleString("es-CL")+" · "+date(f.today)+" · Valores en CLP antes de impuestos. Se usa la UF de hoy para todo el período.":"UF del día no disponible. Los totales que requieren conversión se muestran con un guion."}</small>
    <div className="biz-cards">
      {[
        [FiDollarSign,"Cobros",f.income,"Pagos recibidos"],
        [FiClock,"Trabajo",f.labor,Math.floor(f.minutes/60)+" h "+f.minutes%60+" min de trabajo"],
        [FiActivity,"Gastos",f.expenses,"Otros costos"],
        [FiTrendingUp,"Resultado",f.net,"Cobros menos costos"]
      ].map(([Icon,label,value,hint])=>
        <section key={label}>
          <span><Icon/>{label}</span>
          <strong className={value<0?"negative":""}>{amount(value)}</strong>
          <small>{hint}</small>
        </section>)}
    </div>
    <ProjectPriorities summary={f} projects={projects}/>
    <div className="biz-grid">
      <section>
        <header>
          <h2>Cobros y costos</h2>
          <a className="biz-export"
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(monthlyCsv(f))}
            download={`Finanzas-${f.months[0].key}-a-${f.months.at(-1).key}.csv`}
            title="Descargar los movimientos mensuales del período en CLP">
            <FiDownload/> Exportar CSV
          </a>
        </header>
        <div className="biz-key"><span>Cobros</span><span>Trabajo y gastos</span></div>
        {f.income===0 && !f.labor && !f.expenses ?
          <div className="biz-empty"><FiActivity size={26}/><b>Sin movimientos en este período</b><small>Selecciona otro período para consultar meses anteriores.</small></div> :
        <div className="biz-chart">
          <div className="biz-axis" aria-hidden="true">
            {[1,.75,.5,.25,0].map(t=><small key={t}>{scale.format(max*t)}</small>)}
          </div>
          <div className="biz-scroll"><div className="biz-plot" style={{minWidth:f.months.length*49}}>
          {f.months.map(m=>{
            const label=new Date(m.key+"-15").toLocaleDateString("es-CL",{month:"short",year:"2-digit"});
            return <div key={m.key} tabIndex={0} className="biz-month" aria-label={label+" · "+amount(m.income)+" en cobros y "+amount(m.labor+m.expenses)+" en costos"}>
              <div><i style={{height:(m.income||0)/max*100+"%"}}/><i style={{height:(m.labor+m.expenses)/max*100+"%"}}/></div>
              <small>{label}</small><span>{amount(m.income)} cobrado · {amount(m.labor+m.expenses)} en costos</span>
            </div>;
          })}
        </div></div></div>}
        <small>Incluye movimientos de proyectos cancelados y excluye costos anulados.</small>
      </section>
      <section>
        <h2>Cartera de proyectos</h2>
        <small>Acumulado · Sin proyectos cancelados</small>
        <div className="biz-balance">
          <small>Por cobrar</small>
          <strong>{amount(f.balance)}</strong>
          {f.contracted>0 && f.balance!=null && <>
            <div className="biz-track"><div style={{width:percentWidth(1-f.balance/f.contracted)}}/></div>
            <small>{percent(1-f.balance/f.contracted)} cobrado</small>
          </>}
        </div>
        {[["Contratado",amount(f.contracted)],["Margen sobre contratos",percent(f.margin)]].map(([k,v])=>
          <div className="biz-row" key={k}>{k}<b>{v}</b></div>)}
        {f.missing>0&&<small>Margen pendiente. Proyectos sin costos registrados · {f.missing}</small>}
        <Link to={link}>Ver proyectos <FiArrowUpRight/></Link>
      </section>
    </div>
    <Analytics f={f} projects={projects} quotes={quotes} crm={crm}/>
    <div className="biz-grid">
      <section>
        <h2><FiBriefcase/>Proyectos activos · {f.active.length}</h2>
        {!f.active.length&&<small>Sin proyectos activos.</small>}
        {f.active.map(p=><Link className="biz-item" key={p.id} to={link} state={{ref:p.ref}}>
          <div><b>{p.name}</b><small>{p.client} · {formatMoney(p.balance,p.currency)} por cobrar</small>
          <div className="biz-track"><div style={{width:percentWidth(p.progress/100)}}/></div></div>
          <div>{p.progress} %<small className={p.deadline&&p.deadline<f.today?"negative":""}>{date(p.deadline)}</small>
          <small className={p.margin!=null&&p.margin<0.2?"negative":""}>Margen {percent(p.margin)}</small></div>
        </Link>)}
      </section>
      <section>
        <h2><FiUsers/>Actividad comercial</h2>
        <Link className="biz-row" to="/admin/quotes" state={{openHistory:true}}>Cotizaciones pendientes <b>{quotes?.pending??"—"}</b></Link>
        <Link className="biz-row" to="/admin/quotes" state={{openHistory:true}}>Cotizaciones aceptadas <b>{quotes?.accepted??"—"}</b></Link>
        <Link className="biz-row" to="/admin/crm">Contactos<b>{crm?.length??"—"}</b></Link>
        {(!quotes||!crm)&&<small role="alert">Hay datos comerciales sin cargar. Pulsa actualizar.</small>}
        <h3><FiCalendar/>Seguimientos de hoy y atrasados · {due?.length??"—"}</h3>
        {due?.map(c=><Link key={c.email} className="biz-row" to="/admin/crm" state={{alertEmail:c.email}}>
          <div>{c.name}<small>{c.task||c.channel}</small></div><small className={c.followup<f.today?"negative":""}>{date(c.followup)} {c.followupTime}</small>
        </Link>)}
      </section>
    </div>
  </>;
}

export default function BusinessDashboard(){
  const [business,setBusiness]=useState(true);
  return <>
    <nav className="biz-tabs" aria-label="Vista del dashboard">
      <button aria-pressed={business} onClick={()=>setBusiness(true)}><FiTrendingUp/>Comercial y finanzas</button>
      <button aria-pressed={!business} onClick={()=>setBusiness(false)}><FiGrid/>Portafolio y reservas</button>
    </nav>
    {business?<div className="biz"><Commercial/></div>:<DashboardPage/>}
  </>;
}

const stages = {NEW:"Prospectos", CONTACTED:"Contactados", MEETING:"Reunión", QUOTATION:"Cotización", WON:"Clientes", LOST:"Perdidos"};

function Analytics({f, projects, quotes, crm}) {
  const a = commercialAnalytics(f, projects, quotes);
  const counts = Object.entries(stages).map(([key,label]) =>
    [label, crm?.filter(c=>c.status===key).length]);
  return <>
    <div className="biz-grid">
      <section>
        <header><h2><FiTrendingUp/>Ventas del período</h2><small>CLP</small></header>
        <div className="sales-summary">
          <div><small>Conversión</small><strong>{percent(a.conversion)}</strong>
            <small>{quotes ? `${a.won} de ${a.issued} · Aceptadas` : "Historial no disponible"}</small>
          </div>
          <div><small>Ticket promedio</small><strong>{amount(a.ticket)}</strong>
            <small>Proyectos nuevos sin cancelar · {a.count}</small>
          </div>
        </div>
        <small>Conversión por fecha de la última versión, sin borradores.</small>
        <h3>Servicios más vendidos</h3>
        <small>Valor contratado por servicio principal del proyecto</small>
        {a.services.map(s=><div className="biz-row" key={s.name}>
          <span>{s.name} × {s.count}</span><b>{amount(s.value)}</b>
        </div>)}
        {!a.count && <small>Sin proyectos nuevos en este período.</small>}
      </section>
      <section>
        <h2><FiUsers/>Embudo comercial</h2>
        <small>Etapa actual de todos los contactos</small>
        {counts.map(([label,n])=><div className="sales-stage" key={label}>
          {label}<div className="biz-track"><div style={{width:percentWidth(crm?.length ? n/crm.length : 0)}}/></div><b>{n??"—"}</b>
        </div>)}
      </section>
    </div>
    <div className="biz-grid">
      <section>
        <h2>Comparativa mensual</h2>
        <div className="sales-table">
          <table>
            <thead><tr><th>Mes</th><th>Cobros</th><th>Resultado</th><th>Margen</th></tr></thead>
            <tbody>{[...f.months].reverse().map(m=>{
              const net = m.income==null ? null : m.income-m.labor-m.expenses;
              return <tr key={m.key}><td>{m.key}</td><td>{amount(m.income)}</td>
                <td className={net<0?"negative":""}>{amount(net)}</td>
                <td>{percent(m.income ? net/m.income : null)}</td></tr>;
            })}</tbody>
          </table>
        </div>
        <small>Margen sobre cobros después de trabajo y gastos registrados.</small>
      </section>
      <section>
        <h2>Proyección de cobros</h2>
        <div className="biz-balance"><small>Máximo potencial</small><strong>{amount(a.projection)}</strong></div>
        <div className="biz-row">Saldo total de proyectos<b>{amount(f.balance)}</b></div>
        <div className="biz-row">Propuestas del período pendientes<b>{amount(a.potential)}</b></div>
        <small>Supone que se cobran todos los saldos y se aceptan todas las propuestas pendientes sin proyecto asociado.</small>
      </section>
    </div>
  </>;
}
