import { useRef, useState } from 'react';
import useToast from '../../hooks/useToast';
import { createDemoKey, issueDemoJwt, decodeDemoJwt, verifyDemoJwt, tamperDemoJwt, roles } from '../../services/securityLab';
export default function JwtInspector(){
  const {notify}=useToast(); const key=useRef(null), lock=useRef(false);
  const [role,setRole]=useState('SELLER'),[ttl,setTtl]=useState(300),[token,setToken]=useState(''),[original,setOriginal]=useState(''),[result,setResult]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const decoded=token?decodeDemoJwt(token):null;
  async function perform(action){
    if(lock.current)return;lock.current=true;setBusy(true);setError('');setResult(null);
    try{
      if(action==='generate'){key.current=await createDemoKey();const next=await issueDemoJwt(key.current,role,ttl);setToken(next);setOriginal(next);setResult(await verifyDemoJwt(next,key.current));}
      else {const next=action==='tamper'?tamperDemoJwt(original):action==='restore'?original:token;setToken(next);setResult(await verifyDemoJwt(next,key.current));}
    }catch(err){setError(err.message);}finally{lock.current=false;setBusy(false);}
  }
  async function copy(){try{await navigator.clipboard.writeText(token);notify({type:'success',title:'Token ficticio copiado',scope:'security'});}catch{notify({type:'warning',title:'No se pudo copiar',scope:'security'});}}
  return <section className="jd-lab-panel jd-sec-panel" aria-labelledby="sec-jwt"><div className="jd-lab-panel-head"><h2 id="sec-jwt">JWT Inspector</h2><span className="jd-lab-meta">HS256 / AUTH</span></div>
    <p className="jd-sec-description">Genera un JWT ficticio firmado con una clave HMAC aleatoria, no exportable y temporal. Decodificar no es verificar; el contenido no está cifrado.</p>
    <div className="jd-sec-fields"><label>Rol de ejemplo<select value={role} disabled={busy} onChange={e=>setRole(e.target.value)}>{roles.map(r=><option key={r}>{r}</option>)}</select></label><label>Expiración<select value={ttl} disabled={busy} onChange={e=>setTtl(Number(e.target.value))}><option value={60}>1 minuto</option><option value={300}>5 minutos</option><option value={-60}>Ya expirado</option></select></label></div>
    <div className="jd-sec-actions"><button className="jd-primary" disabled={busy} onClick={()=>void perform('generate')}>{busy?'Procesando…':'Generar token'}</button><button className="jd-secondary" disabled={!token||busy} onClick={()=>void perform('verify')}>Verificar firma y claims</button><button className="jd-secondary" disabled={!token||busy} onClick={()=>void perform('tamper')}>Alterar rol ficticio</button><button className="jd-secondary" disabled={!token||busy} onClick={()=>void perform('restore')}>Restaurar original</button></div>
    {error&&<p role="alert" className="jd-lab-error">{error}</p>}
    {token&&<><div className="jd-sec-label-row"><strong>Token de demostración</strong><button className="jd-secondary jd-lab-mini" onClick={()=>void copy()}>Copiar</button></div><pre className="jd-sec-token" tabIndex={0}>{token.split('.').map((part,i)=><span key={i} className={`jd-sec-segment-${i}`}>{i>0?'.':''}{part}</span>)}</pre><div className="jd-sec-fields"><div><strong>Header</strong><pre className="jd-sec-output">{JSON.stringify(decoded.header,null,2)}</pre></div><div><strong>Payload</strong><pre className="jd-sec-output">{JSON.stringify(decoded.payload,null,2)}</pre></div></div></>}
    {result&&<p role="status" className={`jd-sec-result ${result.valid?'is-good':'is-bad'}`}><strong>{result.valid?'Verificación válida':'Verificación rechazada'}</strong><br/>{result.reason}</p>}
    <p className="jd-lab-small jd-lab-muted">La verificación usa la hora al pulsar el botón; no se actualiza automáticamente. No acepta tokens externos y no inicia sesiones reales.</p>
  </section>;
}
