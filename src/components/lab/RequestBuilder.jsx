import { operations, labBase } from '../../services/labService';
import JsonEditor from './JsonEditor';
export default function RequestBuilder({ operation, setOperation, id, setId, body, setBody, busy, onSend, onReset, expiresAt }) {
  return <form onSubmit={onSend} className="jd-lab-panel jd-lab-request"><div className="jd-lab-panel-head"><h2>Request</h2><span className="jd-lab-meta">HTTP / REST</span></div>
    <fieldset disabled={busy}><label htmlFor="lab-operation">Operación</label><select id="lab-operation" value={operation.value} onChange={event => setOperation(event.target.value)}>{operations.map(item => <option key={item.value} value={item.value}>{item.method} · {item.label}</option>)}</select>
    {operation.item && <><label htmlFor="lab-task-id">ID de tarea</label><input id="lab-task-id" inputMode="numeric" value={id} onChange={event => setId(event.target.value)} maxLength={9}/></>}
    <div className="jd-lab-url"><span className={`jd-lab-method method-${operation.method.toLowerCase()}`}>{operation.method}</span><code>{labBase}/tasks{operation.item ? `/${id}` : ''}</code></div>
    {operation.body && <JsonEditor value={body} onChange={setBody}/>}
    <div className="jd-lab-actions"><button className="jd-primary" type="submit" disabled={busy}>{busy ? 'Ejecutando…' : 'Enviar petición →'}</button><button className="jd-secondary" type="button" disabled={busy} onClick={onReset}>Restablecer datos</button></div></fieldset>
    <p className="jd-lab-muted jd-lab-small">{expiresAt ? `Sesión temporal · vence ${new Date(expiresAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}` : 'Se creará una sesión temporal en la primera petición.'} No ingreses información personal.</p>
  </form>;
}
