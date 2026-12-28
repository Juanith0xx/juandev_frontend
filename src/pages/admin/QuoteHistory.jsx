import {useNavigate} from "react-router-dom";
import {FiTrash2,FiFileText,FiMail,FiEdit2,FiCopy,FiRefreshCw,FiX,FiClock,FiCheck} from "react-icons/fi";
import {useEffect,useRef,useState} from "react";
import api from "../../api/axios";
import {formatMoney} from "../../utils/formatMoney";

const states = {draft:"Borrador",sent:"Enviada",accepted:"Aceptada",rejected:"Rechazada",expired:"Vencida"};
const timestamp = new Intl.DateTimeFormat("es-CL", {
  timeZone:"America/Santiago",day:"2-digit",month:"2-digit",year:"numeric",
  hour:"2-digit",minute:"2-digit",hourCycle:"h23"
});
const actions = {saved:"Guardada",pdf:"PDF generado",sent:"Correo enviado"};

export default function QuoteHistory({initialSearch="",onClose,onCopy,onPreview,onSend,mail}) {
  const navigate=useNavigate();
  const dialog = useRef(null);
  const [filter,setFilter] = useState({search:initialSearch,offset:0,status:"",versions:false});
  const [page,setPage] = useState(null);
  const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false);
  const [change,setChange] = useState(null);
  useEffect(()=>{dialog.current.showModal()},[]);
  useEffect(()=>{
    let active = true;
    const timer = setTimeout(()=>{
      api.get("/quotes/history",{params:filter})
        .then(({data})=>{if(active) setPage(data)})
        .catch(()=>{if(active) setPage({error:true})});
    },200);
    return ()=>{active=false; clearTimeout(timer)};
  },[filter]);
  function refresh(next) {
    setPage(null);
    setChange(null);
    setNotice("");
    setFilter({...filter,offset:0,...next});
  }
  async function removeQuote(row) {
    const {snapshot:q,versions}=row;
    const count=versions===1?"1 versión":versions+" versiones";
    if(!window.confirm("¿Eliminar definitivamente "+q.ref+" de "+q.client+"?\n\nSe borrarán del historial todas las versiones ("+count+"). Esta acción no se puede deshacer. Los correos enviados y los PDF descargados se conservarán.")) return;
    setBusy(true);
    try {
      await api.delete("/quotes/history/"+row.id,{data:{ref:q.ref,versions}});
      refresh({});
      setNotice("Cotización "+q.ref+" eliminada.");
      window.dispatchEvent(new Event("crm-updated"));
    } catch(err) {
      setNotice(err.response?.data?.message || "No se pudo confirmar la eliminación. Actualiza el historial.");
    } finally {setBusy(false)}
  }
  async function update() {
    setBusy(true);
    try {
      const markLost=change.status==="rejected" && Boolean(change.markLost);
      const {data}=await api.patch("/quotes/history/"+change.id,{status:change.status,reason:change.reason,markLost});
      refresh({status:"",offset:filter.offset});
      const stage={WON:"Ganado",LOST:"Perdido",QUOTATION:"Cotización"}[data?.stage];
      setNotice(stage ? "Estado actualizado. CRM · "+stage :
        markLost ? "Cotización rechazada. Se conservó la etapa del contacto ganado." : "Estado actualizado.");
    } catch {setNotice("No se pudo guardar el estado. Actualiza el historial.")}
    finally {setBusy(false)}
  }
  async function project(row){
    if(!row.project_id){
      if(!window.confirm("¿Crear un proyecto privado para "+row.snapshot.client+" con la cotización "+row.snapshot.ref+"?"))return;
      setBusy(true);
      try{
        await api.post("/commercial-projects",{quoteId:row.id});
      }catch(err){
        setNotice(err.response?.data?.message || "No se pudo crear el proyecto.");
        setBusy(false);
        return;
      }
    }
    navigate("/admin/commercial-projects",{state:{ref:row.snapshot.ref}});
  }
  async function preview(row) {
    setBusy(true);
    setNotice("");
    try {
      const {data} = await api.post("/quotes/pdf",{historyId:row.id},{responseType:"blob"});
      onPreview(URL.createObjectURL(data),row.snapshot.ref);
    } catch {setNotice("No se pudo generar el PDF.")}
    finally {setBusy(false)}
  }
  function load(q,edit) {
    if (window.confirm("Se reemplazará el formulario actual. ¿Continuar?")) onCopy(q,edit);
  }
  return <dialog className="quote-catalog quote-history" ref={dialog} onClose={onClose} aria-labelledby="history-title">
    <div className="quote">
      <div className="quote-head"><h2 id="history-title">Historial de cotizaciones</h2>
        <button onClick={onClose}><FiX aria-hidden="true"/>Cerrar</button></div>
      <div className="qh-tools">
        <label>Buscar cotizaciones<input type="search" aria-label="Buscar en el historial" placeholder="Cliente, correo o referencia"
          value={filter.search} onChange={e=>refresh({search:e.target.value})}/></label>
        <label>Filtrar por estado<select aria-label="Filtrar por estado" value={filter.status} onChange={e=>refresh({status:e.target.value})}>
          <option value="">Todos los estados</option>
          {Object.entries(states).map(([k,v])=><option key={k} value={k}>{v}</option>)}
        </select></label>
      </div>
      <div className="quote-head">
        <p>{page?.pending ?? "–"} pendientes de respuesta · {page?.accepted ?? "–"} aceptadas</p>
        <button aria-pressed={filter.versions} onClick={()=>refresh({versions:!filter.versions})}>
          <FiClock aria-hidden="true"/>{filter.versions ? "Solo actuales" : "Incluir anteriores"}</button>
      </div>
      {notice && <p role="status">{notice}</p>}
      {!page ? <p>Cargando…</p> : page.error ? <p role="alert">No se pudo cargar el historial.</p> :
        !page.rows.length ? (filter.status || filter.search || filter.offset ?
          <div className="qh-empty">
            <strong>No hay coincidencias con estos filtros.</strong>
            <p>Para cambiar el estado, busca la cotización y pulsa «Cambiar estado» junto a su estado actual.</p>
            <button onClick={()=>refresh({search:"",status:"",versions:false})}>Ver todas las cotizaciones</button>
          </div> : <p>Sin cotizaciones para mostrar.</p>) :
        <ul>{page.rows.map(row=>{
          const {snapshot:q,id,created_at,action,total,status,current} = row;
          const editable = current && ["draft","sent"].includes(status);
          return <li key={id}>
            <dl className="qh-details">
              <dt>Nombre del cliente</dt><dd><strong>{q.client}</strong></dd>
              <dt>Correo del cliente</dt><dd>{q.email || "Sin registrar"}</dd>
              <dt>Teléfono</dt><dd>{q.phone || "Sin registrar"}</dd>
              <dt>N.º de cotización</dt><dd>{q.ref}{!current && " · Versión anterior"}</dd>
              <dt>Estado</dt><dd>
                <div className="qh-status-row"><span className="qh-state" data-state={status}>{states[status]}</span>
                  {current && change?.id!==id && <button disabled={busy} onClick={()=>setChange({id,status:status==="expired"?"sent":status,reason:row.rejection_reason || ""})}><FiRefreshCw aria-hidden="true"/>Cambiar estado</button>}
                </div>
            {change?.id===id && <div className="qh-editor">
              <label>Nuevo estado<select autoFocus aria-label="Estado comercial" value={change.status} onChange={e=>setChange({...change,status:e.target.value})}>
                {Object.entries(states).filter(([k])=>k!=="expired").map(([k,v])=><option key={k} value={k}>{v}</option>)}
              </select></label>
              {change.status==="rejected" && <textarea aria-label="Motivo de rechazo" placeholder="Motivo de rechazo (opcional)" maxLength={300}
                value={change.reason} onChange={e=>setChange({...change,reason:e.target.value})}/>}
              {change.status==="rejected" && q.email && <label className="qh-loss">
                <input type="checkbox" checked={Boolean(change.markLost)}
                  onChange={e=>setChange({...change,markLost:e.target.checked})}/>
                Marcar también como perdido en el CRM (excepto clientes ganados)
              </label>}
              {!q.email && <p>Sin correo asociado. Solo se actualizará la cotización.</p>}
              <div className="qh-actions"><button disabled={busy} onClick={()=>setChange(null)}><FiX aria-hidden="true"/>Cancelar</button>
                <button disabled={busy} className="theme-btn-primary" onClick={update}><FiCheck aria-hidden="true"/>Guardar estado</button></div>
            </div>}
              </dd>
              <dt>Fecha y hora</dt><dd><time dateTime={created_at}>{timestamp.format(new Date(created_at)).replace(", ", " · ")}</time> · {actions[action]}</dd>
              <dt>Vigencia de la cotización</dt><dd>{q.days} {q.days===1?"día":"días"} · Hasta el {row.deadline}</dd>
            </dl>
            <div className="qh-summary"><span>{q.items.map(i=>i.name).join(" · ")}</span>
              <strong>{q.breakdown?.label} {formatMoney(Number(total),q.currency)}</strong></div>
            {row.rejection_reason && <p>Motivo de rechazo · {row.rejection_reason}</p>}
            <div className="qh-actions">
              <button disabled={busy} onClick={()=>preview(row)}><FiFileText aria-hidden="true"/>Ver PDF</button>
              {editable && !row.outdated && <button disabled={busy || !mail} onClick={()=>onSend(row)}><FiMail aria-hidden="true"/>{status==="sent"?"Reenviar":"Enviar"}</button>}
              {editable && <button disabled={busy} onClick={()=>load(q,true)}><FiEdit2 aria-hidden="true"/>Editar</button>}
              <button disabled={busy} onClick={()=>load(q,false)}><FiCopy aria-hidden="true"/>Duplicar</button>
              {current && (row.project_id || status==="accepted") &&
                <button disabled={busy} onClick={()=>project(row)}>{row.project_id?"Ver proyecto":"Convertir en proyecto"}</button>}

              {current && !row.project_id && <button className="qh-delete" disabled={busy || !row.versions}
                onClick={()=>removeQuote(row)}><FiTrash2 aria-hidden="true"/>Eliminar</button>}
            </div>
            {current && row.project_id && <p>Eliminación bloqueada por proyecto asociado.</p>}
          </li>;
        })}</ul>}
      {(filter.offset>0 || page?.more) && <div className="quote-head">
        <button disabled={!filter.offset} onClick={()=>refresh({offset:filter.offset-10})}>Anterior</button>
        <span>{filter.offset/10+1}</span>
        <button disabled={!page?.more} onClick={()=>refresh({offset:filter.offset+10})}>Siguiente</button>
      </div>}
    </div>
  </dialog>;
}
