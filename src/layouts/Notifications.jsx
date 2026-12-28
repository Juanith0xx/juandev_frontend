import {readActivities,reminders} from "../utils/activities";
import {useEffect,useRef,useState} from "react";
import {useLocation,useNavigate} from "react-router-dom";
import {FaWhatsapp} from "react-icons/fa";
import {FiPhone,FiMail,FiAlertCircle,FiRefreshCw,FiCheckCircle,FiBell,FiCalendar,FiCheck,FiClock,FiFileText,FiX} from "react-icons/fi";
import api from "../api/axios";
import "../styles/notifications.css";

const stages={NEW:"Prospecto",CONTACTED:"Contactado",MEETING:"Reunión",QUOTATION:"Cotización",WON:"Ganado",LOST:"Perdido"};
const channels={
  Llamada:["Llamar",FiPhone],
  WhatsApp:["Contactar por WhatsApp",FaWhatsapp],
  Correo:["Enviar correo",FiMail],
  Reunión:["Reunión",FiCalendar],
  Otro:["Otro seguimiento",FiClock]
};
const icons={activity:FiBell,delivery:FiCalendar,quote:FiFileText,meeting:FiCalendar,followup:FiClock};
export default function Notifications({account}){
  const storage="crm-read:"+account;
  const [read,setRead]=useState(()=>{
    try{
      const values=JSON.parse(localStorage.getItem(storage));
      return new Set(Array.isArray(values)?values:[]);
    }catch{return new Set()}
  });
  const [items,setItems]=useState(null);
  const [error,setError]=useState(false);
  const [open,setOpen]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const navigate=useNavigate();
  const location=useLocation();
  const root=useRef(null);
  const trigger=useRef(null);
  const unread=items?.filter(item=>!read.has(item.id)).length||0;
  useEffect(()=>{
    let active=true, pending=false, retry;
    async function load(retried=false){
      if(document.hidden || pending)return;
      pending=true;
      clearTimeout(retry);
      setError(false);
      try{
        const {data}=await api.get("/crm/notifications",{timeout:10000});
        if(!Array.isArray(data))throw new Error("Formato inválido");
        let local=[];
        try {local=reminders(readActivities(account))} catch { /* Browser storage unavailable */ }
        if(active){setItems([...local,...data]);setError(false)}
      }catch(err){
        if(!active)return;
        const code=err.response?.status;
        if(retried!==true && (!code || code>=500)){
          retry=setTimeout(()=>load(true),1500);
          return;
        }
        setError(code===401?"Vuelve a iniciar sesión para ver tus avisos.":
          code===403?"Tu cuenta no tiene acceso a los avisos.":
          code===404?"La ruta de notificaciones no está disponible.":
          code?"El servidor no pudo cargar los avisos.":"No hay conexión con el servidor.");
      }finally{pending=false}
    }
    load();
    const timer=setInterval(load,60000);
    window.addEventListener("focus",load);
    window.addEventListener("crm-updated",load);
    return ()=>{active=false;clearTimeout(retry);clearInterval(timer);window.removeEventListener("crm-updated",load);window.removeEventListener("focus",load)};
  },[location.key,attempt,account]);
  useEffect(()=>{
    if(!open)return;
    function outside(e){if(!root.current?.contains(e.target))setOpen(false)}
    function escape(e){if(e.key==="Escape"){setOpen(false);trigger.current?.focus()}}
    document.addEventListener("pointerdown",outside);
    document.addEventListener("focusin",outside);
    document.addEventListener("keydown",escape);
    return ()=>{
      document.removeEventListener("pointerdown",outside);
      document.removeEventListener("focusin",outside);
      document.removeEventListener("keydown",escape);
    };
  },[open]);
  function mark(id){
    const next=new Set(items.filter(i=>!id||i.id===id||read.has(i.id)).map(i=>i.id));
    setRead(next);
    try{localStorage.setItem(storage,JSON.stringify([...next]))}catch{/* Session only */}
  }
  function visit(item){
    mark(item.id);
    setOpen(false);
    if(item.kind==="activity")navigate("/admin",{state:{activityId:item.activityId}});
    else if(item.kind==="delivery")navigate("/admin/commercial-projects",{state:{ref:item.ref}});
    else if(item.kind==="quote")navigate("/admin/quotes",{state:{quoteRef:item.ref}});
    else navigate("/admin/crm",{state:{alertEmail:item.email}});
  }
  return <div className="jd-alerts" ref={root}>
    <button ref={trigger} className="jd-bell" aria-expanded={open} aria-label={"Notificaciones, "+unread+" sin leer"}
      onClick={()=>{if(!open)setAttempt(n=>n+1);setOpen(!open)}}>
      <FiBell size={18}/>{unread>0 && <b>{unread>99?"99+":unread}</b>}
    </button>
    {open && <section aria-label="Centro de notificaciones" className="jd-inbox">
      <div className="jd-inbox-head"><FiBell size={18}/><strong>Notificaciones</strong><button aria-label="Cerrar notificaciones" onClick={()=>{setOpen(false);trigger.current.focus()}}><FiX size={18}/></button></div>
      {error ? <div className="jd-inbox-state" role="alert">
        <span><FiAlertCircle size={23}/></span>
        <strong>No se pudieron actualizar los avisos</strong>
        <small>{error}</small>
        <button onClick={()=>setAttempt(n=>n+1)}><FiRefreshCw/>Reintentar</button>
      </div> :
        !items ? <div className="jd-inbox-state" role="status"><FiRefreshCw/>Cargando avisos…</div> :
        !items.length ? <div className="jd-inbox-state" role="status">
          <span><FiCheckCircle size={23}/></span>
          <strong>Estás al día</strong>
          <small>No tienes avisos pendientes.</small>
        </div> : <>
          <div><small>{unread} sin leer</small><button disabled={!unread} onClick={()=>mark()}><FiCheck/>Marcar todas como leídas</button></div>
          <ul>{items.map(item=>{
            const followup=item.kind==="followup";
            const [action,Icon]=followup ? (channels[item.channel] || ["Contactar",FiClock]) : ["",icons[item.kind]];
            const title=item.kind==="activity"?item.channel:item.kind==="delivery"?(item.overdue?"Entrega atrasada":"Entrega próxima"):item.kind==="quote"?"Cotización vencida":item.kind==="meeting"?"Reunión confirmada":action+(item.overdue?" · Atrasado":" · Hoy");
            return <li key={item.id}><button onClick={()=>visit(item)}>
              <Icon size={18}/><span><strong>{title}</strong><span>{item.name}</span>
                {stages[item.stage] && <small className="jd-inbox-stage">Etapa comercial · {stages[item.stage]}</small>}
                {item.task && <span className="jd-inbox-task">{item.task}</span>}
                <small>{item.ref && item.ref+" · "}{item.date} {item.hour}</small></span>
              {!read.has(item.id) && <i aria-label="Sin leer"/>}
            </button></li>;
          })}</ul>
        </>}
    </section>}
  </div>;
}
