import {useState} from "react";
import QuoteEmail from "./QuoteEmail";
import {FiMail,FiLink,FiCopy,FiExternalLink} from "react-icons/fi";
import api from "../../api/axios";

export default function PortalAccess({project,busy,setBusy,onChange,dirty}){
  const [link,setLink]=useState("");
  const [choice,setChoice]=useState(null);
  const [message,setMessage]=useState("");
  const [mail,setMail]=useState(null);
  const local=location.protocol!=="https:"||["localhost","127.0.0.1"].includes(location.hostname);
  const stamp=value=>value?new Date(value).toLocaleString("es-CL",{hourCycle:"h23",timeZone:"America/Santiago"}):"Sin actividad";
  async function refresh(){
    setBusy(true);
    try{
      const {data}=await api.get("/commercial-projects/"+project.id+"/portal/stats");
      if(!data||data.digest!==latest.digest){
        setLink("");
        setMessage("El acceso cambió. Vuelve a abrir el proyecto.");
        return;
      }
      onChange({events:project.events.map(e=>e===latest?data:e)});
      setMessage("Actividad actualizada.");
    }catch{setMessage("No se pudo actualizar la actividad.")}
    finally{setBusy(false)}
  }
  async function compose(){
    setBusy(true);
    try{
      const {data}=await api.get("/quotes/status");
      if(data.connected||local)setMail(data);
      else setMessage("Conecta Gmail en Cotizaciones.");
    }catch{setMessage("No se pudo comprobar Gmail.")}
    finally{setBusy(false)}
  }
  function closeMail(email,saved,result){
    setMail(null);
    if(!email)return;
    if(saved&&result.revision===project.revision)onChange({events:result.events});
    setMessage(saved?"Invitación enviada a "+email:"Invitación enviada. No se pudo confirmar el historial.");
  }
  const grant=e=>e.action==="portal"&&(e.environment||"local")===(local?"local":"production");
  const latest=project.events.find(grant);
  const active=latest?.mode==="create"&&Date.parse(latest.expires)>Date.now();
  const current=project.events.find(e=>grant(e)||["workflow","update"].includes(e.action))===latest;
  const report=choice?.revision===project.revision?choice.value:Boolean(active&&current&&latest.report);
  async function change(mode){
    const notice=mode==="revoke"?"Se revocará el acceso al portal.":
      report?"El nuevo enlace permitirá descargar el PDF con hallazgos y capturas.":
      "El nuevo enlace no permitirá descargar el PDF.";
    if(active&&!window.confirm(notice+" El enlace actual dejará de funcionar. ¿Continuar?"))return;
    setBusy(true);
    setMessage("");
    try{
      const {data}=await api.post("/commercial-projects/"+project.id+"/portal",{mode,revision:project.revision,report});
      onChange({revision:data.revision,events:data.events});
      setChoice(null);
      setLink(data.token?location.origin+"/portal/"+project.id+"#"+data.token:"");
      setMessage(data.token?"Copia el enlace ahora. Al cerrar la ficha tendrás que generar otro.":"Acceso revocado.");
    }catch{setMessage("No se pudo confirmar el cambio. Recarga la ficha para comprobar el acceso.")}
    finally{setBusy(false)}
  }
  async function copy(){
    try{await navigator.clipboard.writeText(link);setMessage("Enlace copiado.")}
    catch{setMessage("Selecciona el enlace y cópialo manualmente.")}
  }
  return <details className="portal-access">
    <summary><FiLink/> Portal del cliente · {active?"Activo":"Sin acceso"}</summary>
    <div>
      <small>Cualquier persona con el enlace podrá consultar el avance, las fechas, los entregables y los pagos durante 30 días. Los costos y las notas internas son privados.</small>
      {active && <strong>Vence el {new Date(latest.expires).toLocaleDateString("es-CL")} · {latest.report&&current?"PDF compartido":"Sin PDF"}</strong>}
      {latest?.mode==="create"&&<div className="portal-stats">
        <div><strong>Aperturas · {latest.visits||0}</strong><small>{stamp(latest.last_visits)}</small></div>
        <div><strong>Descargas · {latest.downloads||0}</strong><small>{stamp(latest.last_downloads)}</small></div>
        <button disabled={busy} onClick={refresh}>Actualizar actividad</button>
        <small>Enlace actual · Hora de Chile · Incluye tus pruebas.</small>
      </div>}
      {project.workflow && <label><input type="checkbox" checked={report} onChange={e=>setChoice({revision:project.revision,value:e.target.checked})}/> Incluir el informe guardado con hallazgos y capturas</label>}
      {active && project.workflow && <small>{report?"Al renovar, se incluirá el PDF.":"Para habilitar la descarga, marca la casilla y renueva el enlace."}</small>}
      {dirty && <small>Guarda o descarta los cambios del plan antes de crear el enlace.</small>}
      <nav>
        <button disabled={busy||dirty} onClick={()=>change("create")}>{active?"Renovar enlace":"Crear enlace privado"}</button>
        {active && <button disabled={busy} onClick={()=>change("revoke")}>Revocar acceso</button>}
      </nav>
      {link&&active&&<>
        <input aria-label="Enlace privado" readOnly value={link} onFocus={e=>e.target.select()}/>
        <nav><button onClick={copy}><FiCopy/>Copiar enlace</button>
          <a href={link} target="_blank" rel="noreferrer"><FiExternalLink/>Ver como cliente</a></nav>
        <button disabled={busy} onClick={compose}><FiMail/>{local?"Vista previa de invitación":"Enviar enlace por Gmail"}</button>
        {mail&&<QuoteEmail quote={{client:project.client,email:project.email,ref:project.ref}} sender={mail.sender}
          signature={mail.signature} portal={{kind:"Portal del cliente",id:project.id,name:project.name,
          pdf:latest.report&&current,expires:new Date(latest.expires).toLocaleDateString("es-CL"),
          link,local,token:link.split("#")[1]}} onClose={closeMail}/>}
        {local&&<small>Enlace local de prueba. No lo envíes al cliente.</small>}
      </>}
      {message&&<p role="status">{message}</p>}
    </div>
  </details>;
}
