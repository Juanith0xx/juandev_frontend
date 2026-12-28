import {useEffect,useState} from "react";
import {useLocation,useParams} from "react-router-dom";
import Brand from "../../components/common/Brand";
import ThemeToggle from "../../components/common/ThemeToggle";
import {FaWhatsapp} from "react-icons/fa";
import {FiClock,FiCalendar,FiCircle,FiCheckCircle,FiDownload,FiLock} from "react-icons/fi";
import {formatMoney} from "../../utils/formatMoney";

const stages={pending:"Pendiente de inicio",active:"En desarrollo",review:"En revisión",
  waiting:"Esperando al cliente",done:"Finalizado",cancelled:"Cancelado"};
const date=value=>value?value.split("-").reverse().join("/"):"Por definir";

export default function ClientPortal(){
  const {id}=useParams();
  const {hash}=useLocation();
  const token=hash.slice(1);
  const [project,setProject]=useState(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const url=(import.meta.env.VITE_API_URL||"http://localhost:3000/api")+"/client-portal/"+encodeURIComponent(id);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      setError("");
      setProject(null);
      try{
        const response=await fetch(url,{headers:{"X-Portal-Token":token},signal:controller.signal,cache:"no-store"});
        if(!response.ok)throw new Error();
        const data=await response.json();
        if(!controller.signal.aborted)setProject(data);
      }catch{if(!controller.signal.aborted)setError("No se pudo abrir el proyecto. Comprueba tu conexión o solicita un enlace vigente.")}
    }
    load();
    return ()=>controller.abort();
  },[url,token]);
  async function download(){
    setBusy(true);
    setError("");
    try{
      const response=await fetch(url+"?pdf=1",{headers:{"X-Portal-Token":token},cache:"no-store"});
      if(!response.ok||!response.headers.get("content-type")?.includes("application/pdf"))throw new Error();
      const a=document.createElement("a");
      a.href=URL.createObjectURL(await response.blob());
      a.download="Informe-"+project.ref+".pdf";
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch{setError("El informe no está disponible. Actualiza la página o solicita una nueva versión.")}
    finally{setBusy(false)}
  }
  const p=project;
  const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Santiago"}).format(new Date());
  const upcoming=p?.phases.filter(x=>x.completed<x.count&&x.deadline).sort((a,b)=>a.deadline.localeCompare(b.deadline))[0];
  const deadline=upcoming?.deadline||p?.deadline;
  return <div className="jd-public"><main className="quote cp client-portal">
    <div className="quote-head"><div className="jd-brand"><Brand/></div><nav><small><FiLock/> Portal del cliente</small><ThemeToggle/></nav></div>
    {error&&<p role="alert">{error}</p>}
    {!p&&!error&&<p role="status">Cargando proyecto…</p>}
    {p&&<>
      <article>
        <small>{p.client} · {p.ref}</small>
        <h1>{p.name}</h1>
        <div className="quote-head"><strong>{stages[p.stage]} · {p.progress} %</strong><small>Entrega · {date(p.deadline)}</small></div>
        <progress max="100" value={p.progress} aria-label="Avance del proyecto"/>
        {!["done","cancelled"].includes(p.stage)&&<div className="portal-next">
          <FiCalendar/><div><small>{deadline&&deadline<today?"Entrega pendiente":"Próxima entrega"}</small>
          <strong>{upcoming?.name||(deadline?"Entrega del proyecto":"Fecha por definir")}</strong></div>
          {deadline&&<strong>{date(deadline)}</strong>}
        </div>}
        <nav className="portal-actions">
        {p.report&&<button className="theme-btn-primary" disabled={busy} onClick={download}><FiDownload/>Descargar informe {p.progress===100?"final":"parcial"}</button>}
        <a href="https://wa.me/56953710480" target="_blank" rel="noreferrer"><FaWhatsapp/>Contactar por WhatsApp</a>
        </nav>
      </article>
      <article>
        <h2>Etapas y entregables</h2>
        {!p.phases.length&&<small>Plan de trabajo por definir.</small>}
        <ol className="portal-timeline">
          {p.phases.map((phase,i)=>{
            const done=phase.completed===phase.count;
            const late=!done&&phase.deadline&&phase.deadline<today;
            const Icon=done?FiCheckCircle:late||phase.completed?FiClock:FiCircle;
            const state=done?"done":late?"late":phase.completed?"active":"pending";
            return <li key={i} className={"step-"+state}>
              <Icon className="portal-marker"/>
              <div className="quote-head"><strong>{phase.name}</strong>
                <span>{done?"Completada":late?"Atrasada":phase.completed?"En curso":"Pendiente"}</span></div>
              <small>{phase.completed} de {phase.count} tareas · Entrega {date(phase.deadline)}</small>
              {phase.deliverable&&<p>{phase.deliverable}</p>}
            </li>;
          })}
        </ol>
      </article>
      <article>
        <h2>Pagos</h2>
        <div className="cp-totals">{[["Contratado",p.total],["Recibido",p.paid],["Saldo pendiente",p.balance]].map(([title,n])=>
          <div key={title}>{title}<strong>{formatMoney(n,p.currency)}</strong></div>)}</div>
        {p.payments.map((e,i)=><div key={i} className="quote-head"><small>{new Date(e.at).toLocaleDateString("es-CL",{timeZone:"America/Santiago"})}</small><strong>{formatMoney(e.amount,p.currency)}</strong></div>)}
      </article>
      <small>Acceso de solo lectura hasta el {new Date(p.expires).toLocaleDateString("es-CL")} · Mantén este enlace en privado.</small>
    </>}
  </main></div>;
}
