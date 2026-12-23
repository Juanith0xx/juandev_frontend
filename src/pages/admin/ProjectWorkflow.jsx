import {useEffect,useState} from "react";
import {FiArrowUp,FiArrowDown,FiCheckCircle,FiPlus,FiTrash2,FiEdit2} from "react-icons/fi";
import {phase,templates,suggested} from "../../services/projectTemplates";
import api from "../../api/axios";

const url="/commercial-projects";
export default function ProjectWorkflow({project,busy,setBusy,onSaved}){
  const [custom,setCustom]=useState([]);
  const [selected,select]=useState(suggested(project.name));
  const [draft,setDraft]=useState(null);
  const [edit,setEdit]=useState(false);
  const [message,setMessage]=useState("");
  const [templateName,setTemplateName]=useState("");
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    api.get(url+"/templates").then(({data})=>setCustom(data)).catch(()=>setFailed(true));
  },[]);
  const choices=[...templates,...custom];
  const plan=draft||project.workflow;
  const phases=plan?.phases||[];
  const tasks=phases.flatMap(p=>p.tasks);
  const completed=tasks.filter(t=>t.done).length;
  const total=phases.reduce((n,p)=>n+Number(p.weight),0);
  const score=phases.reduce((n,p)=>n+p.weight*p.tasks.filter(t=>t.done).length/p.tasks.length,0);
  const progress=completed===tasks.length?100:Math.min(99,Math.round(score));
  const valid=total===100 && plan?.name.trim() && phases.every(p=>p.name.trim() && p.weight>0 && Number.isInteger(p.weight) &&
    (!p.starts || !p.deadline || p.starts<=p.deadline) && p.tasks.every(t=>t.name.trim()));
  const locked=busy||project.stage==="cancelled";
  function modify(fn){
    if(locked)return;
    const next=structuredClone(plan);
    fn(next);
    setDraft(next);
    setMessage("");
  }
  function apply(){
    if(plan && !window.confirm("¿Reemplazar etapas, tareas y notas? Puedes descartar el cambio antes de guardar."))return;
    const {name,phases}=choices[selected];
    setDraft(structuredClone({name,phases}));
    setEdit(name==="Personalizado");
    setMessage("");
  }
  async function save(asTemplate){
    if(!valid || locked)return;
    if(!asTemplate && !project.workflow && project.progress>0 &&
      !window.confirm("El avance manual pasará de "+project.progress+" % a "+progress+" %. ¿Continuar?"))return;
    setBusy(true);
    setMessage("");
    try{
      if(asTemplate){
        const {data}=await api.post(url+"/templates",{name:templateName.trim(),phases});
        setCustom(prev=>[...prev,data]);
        setTemplateName("");
        setMessage("Plantilla guardada sin fechas, notas ni tareas completadas.");
      }else{
        const {data}=await api.patch(url+"/"+project.id,{revision:project.revision,action:"workflow",workflow:plan});
        onSaved(data);
        setDraft(null);
        setEdit(false);
        setMessage("Plan guardado · "+data.progress+" % de avance");
        window.dispatchEvent(new Event("crm-updated"));
      }
    }catch(err){setMessage(err.response?.data?.message||"No se pudo guardar el plan. Revisa la conexión.")}
    finally{setBusy(false)}
  }
  return <section className="wf">
    <div className="quote-head"><h3>Plan de ejecución</h3>
      {plan && <button disabled={locked} onClick={()=>setEdit(!edit)}><FiEdit2/>{edit?"Ver tareas":"Editar etapas"}</button>}
    </div>
    {(!plan||edit) && <>
      <div className="wf-picker">
        <label>Plantilla<select value={selected} onChange={e=>select(Number(e.target.value))}>
          {choices.map((t,i)=><option key={t.id||t.name} value={i}>{t.name}{t.id?" · Personal":""}</option>)}
        </select></label>
        <button disabled={locked} onClick={apply}>{plan?"Reemplazar plan":"Usar plantilla"}</button>
      </div>
      {failed && <p role="alert">No se pudieron cargar las plantillas personales.</p>}
    </>}
    {plan && <>
      <small>El avance se calcula por el peso de cada etapa. Guarda el plan para actualizar el proyecto.</small>
      {edit?<label>Nombre del plan<input maxLength={100} value={plan.name} onChange={e=>modify(w=>w.name=e.target.value)}/></label>:<strong>{plan.name}</strong>}
      <div className="quote-head"><span>{completed} de {tasks.length} tareas completadas</span>
        <strong aria-live="polite">{valid?progress+" %":"Peso total · "+total+" %"}</strong></div>
      <progress max="100" value={valid?progress:0}/>
      {phases.map((p,i)=>{
        const done=p.tasks.filter(t=>t.done).length;
        const update=fn=>modify(w=>fn(w.phases[i]));
        return <details key={i} open={edit || undefined} className={done===p.tasks.length?"wf-done":""}>
          <summary><span>{i+1}. {p.name||"Nueva etapa"} {done===p.tasks.length && <FiCheckCircle/>}</span>
            <small>{done}/{p.tasks.length} · {p.weight} %</small></summary>
          {edit && <div className="wf-picker">
            <label>Etapa<input value={p.name} maxLength={120} onChange={e=>update(x=>x.name=e.target.value)}/></label>
            <label>Peso (%)<input type="number" min="1" max="100" value={p.weight} onChange={e=>update(x=>x.weight=e.target.value===""?"":Number(e.target.value))}/></label>
          </div>}
          {p.tasks.map((t,j)=><div key={j} className="wf-task">
            <input type="checkbox" aria-label={"Completar "+t.name} checked={t.done} disabled={locked}
              onChange={e=>update(x=>x.tasks[j].done=e.target.checked)}/>
            {edit?<input aria-label={"Tarea "+(j+1)} value={t.name} maxLength={160} onChange={e=>update(x=>x.tasks[j].name=e.target.value)}/>:<span>{t.name}</span>}
            {edit && <button aria-label={"Quitar tarea "+(j+1)} disabled={p.tasks.length===1||locked}
              onClick={()=>update(x=>x.tasks.splice(j,1))}><FiTrash2/></button>}
          </div>)}
          {edit && <div className="quote-head">
            <button aria-label={"Subir etapa "+(i+1)} disabled={locked||i===0} onClick={()=>modify(w=>w.phases.splice(i-1,0,w.phases.splice(i,1)[0]))}><FiArrowUp/></button>
            <button aria-label={"Bajar etapa "+(i+1)} disabled={locked||i===phases.length-1} onClick={()=>modify(w=>w.phases.splice(i+1,0,w.phases.splice(i,1)[0]))}><FiArrowDown/></button>
            <button disabled={locked||p.tasks.length>=30} onClick={()=>update(x=>x.tasks.push({name:"",done:false}))}><FiPlus/>Tarea</button>
            <button disabled={locked||phases.length===1} onClick={()=>{if(window.confirm("¿Quitar esta etapa y sus tareas?"))modify(w=>w.phases.splice(i,1))}}>Quitar etapa</button>
          </div>}
          <div className="quote-fields">
            <label>Inicio<input type="date" value={p.starts} onChange={e=>update(x=>x.starts=e.target.value)}/></label>
            <label>Entrega<input type="date" min={p.starts} value={p.deadline} onChange={e=>update(x=>x.deadline=e.target.value)}/></label>
          </div>
          <label>Entregable<input maxLength={240} placeholder="Documento o resultado esperado" value={p.deliverable} onChange={e=>update(x=>x.deliverable=e.target.value)}/></label>
          <label>Notas<textarea rows={2} maxLength={1000} value={p.notes} onChange={e=>update(x=>x.notes=e.target.value)}/></label>
        </details>;
      })}
      {edit && <>
        <button disabled={locked||phases.length>=30} onClick={()=>modify(w=>w.phases.push(phase()))}><FiPlus/>Agregar etapa</button>
        <div className="wf-picker">
          <label>Guardar estructura para otros proyectos<input value={templateName} maxLength={100} placeholder="Nombre de la nueva plantilla" onChange={e=>setTemplateName(e.target.value)}/></label>
          <button disabled={locked||!valid||!templateName.trim()} onClick={()=>save(true)}>Guardar plantilla</button>
        </div>
      </>}
      {!valid && <p role="alert">Completa los nombres y tareas, revisa las fechas y asigna pesos enteros positivos que sumen 100 %.</p>}
      {draft && <div className="wf-save quote-head">
        <button disabled={busy} onClick={()=>{setDraft(null);setEdit(false);setMessage("")}}>Descartar cambios</button>
        <button className="theme-btn-primary" disabled={locked||!valid} onClick={()=>save(false)}>Guardar plan y avance</button>
      </div>}
    </>}
    {project.stage==="cancelled" && <p>Para editar el plan, reactiva el proyecto en Planificación.</p>}
    {message && <p role="status">{message}</p>}
  </section>;
}
