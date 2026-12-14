import {useState} from 'react';
import {roles,permissions,authorize} from '../../services/securityLab';
export default function RbacSimulator(){
 const [role,setRole]=useState('SELLER'),[authenticated,setAuthenticated]=useState(true);
 const rows=permissions.map(p=>({...p,status:authorize(role,p.id,authenticated)})); const allowed=rows.filter(p=>p.status===200).length;
 return <section className="jd-lab-panel jd-sec-panel" aria-labelledby="sec-rbac"><div className="jd-lab-panel-head"><h2 id="sec-rbac">RBAC Simulator</h2><span className="jd-lab-meta">AUTHORIZATION</span></div><p className="jd-sec-description">Matriz de permisos ficticia inspirada en un sistema comercial. Las decisiones se ejecutan en JavaScript, no en un servidor.</p>
 <div className="jd-sec-tabs">{roles.map((r,i)=><button key={r} aria-pressed={role===r} onClick={()=>setRole(r)}>{['Administrador','Vendedor','Cliente'][i]}</button>)}</div><label className="jd-sec-check"><input type="checkbox" checked={authenticated} onChange={e=>setAuthenticated(e.target.checked)}/> Sesión ficticia autenticada</label>
 <div className="jd-sec-metrics"><div><strong>{allowed}</strong><small>Concedidos</small></div><div><strong>{rows.length-allowed}</strong><small>Denegados</small></div></div>
 <div className="jd-sec-rows" aria-live="polite">{rows.map(p=><div key={p.id}><span>{p.label}</span><code className={p.status===200?'jd-lab-good':'jd-lab-bad'}>{p.status===200?'200 OK':p.status===401?'401 Unauthorized':'403 Forbidden'}</code></div>)}</div>
 <p className="jd-lab-small jd-lab-muted">401: falta autenticación válida. 403: usuario autenticado sin permiso. El backend real debe validar cada acción.</p></section>;
}
