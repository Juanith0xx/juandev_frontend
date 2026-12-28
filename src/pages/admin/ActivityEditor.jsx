import {FiBell,FiPhone,FiUsers} from "react-icons/fi";

const types={"Reunión":FiUsers,"Llamada":FiPhone,"Recordatorio":FiBell};

export function ActivityEntry({row,edit}) {
  const Icon=types[row.type] || FiBell;
  return <button className="activity-entry" data-type={row.type} onClick={()=>edit(row)}>
    <Icon/><div><b>{row.title}</b><small>{row.type} · {row.date.split("-").reverse().join("/")} · {row.time}</small></div>
    <span>{row.done?"Completada":"Editar"}</span>
  </button>;
}

export default function ActivityEditor({row,crm,active,save,cancel,busy}) {
  const contacts=crm || [];
  return <form className="activity-form" onSubmit={e=>{
    e.preventDefault();
    const fields=Object.fromEntries(new FormData(e.currentTarget));
    save({...row,...fields,title:fields.title.trim()});
  }}>
    <h3>{row.id?"Editar actividad":"Nueva actividad"}</h3>
    <label>Actividad<input name="title" required pattern=".*\S.*" maxLength={120} defaultValue={row.title}/></label>
    <label>Tipo<select name="type" defaultValue={row.type}>{Object.keys(types).map(t=><option key={t}>{t}</option>)}</select></label>
    <label>Fecha<input type="date" required name="date" defaultValue={row.date}/></label>
    <label>Hora de Chile (24 h)<input name="time" required placeholder="HH:mm" pattern="([01][0-9]|2[0-3]):[0-5][0-9]" defaultValue={row.time}/></label>
    <label>Cliente<select name="email" defaultValue={row.email}>
      <option value="">Sin cliente</option>
      {row.email&&!contacts.some(c=>c.email===row.email)&&<option>{row.email}</option>}
      {contacts.map(c=><option key={c.email} value={c.email}>{c.name} · {c.email}</option>)}
    </select></label>
    <label>Proyecto<select name="ref" defaultValue={row.ref}>
      <option value="">Sin proyecto</option>
      {row.ref&&!active.some(p=>p.ref===row.ref)&&<option>{row.ref}</option>}
      {active.map(p=><option key={p.ref} value={p.ref}>{p.name} · {p.client}</option>)}
    </select></label>
    <label>Aviso en el panel<select name="notice" defaultValue={row.notice??"15"}>
      <option value="">Sin aviso</option><option value="0">A la hora indicada</option>
      <option value="15">15 minutos antes</option><option value="60">1 hora antes</option>
    </select></label>
    <small>Se guarda en tu cuenta. Los avisos aparecen al usar el panel.</small>
    <footer>
      {row.id&&<button disabled={busy} type="button" onClick={()=>save({...row,done:!row.done})}>{row.done?"Reabrir":"Marcar como completada"}</button>}
      <button disabled={busy} type="button" onClick={cancel}>Cancelar</button>
      <button disabled={busy} type="submit">Guardar actividad</button>
    </footer>
  </form>;
}
