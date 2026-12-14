import {useState} from 'react';
import {validateDemo} from '../../services/securityLab';
const good={name:'Cliente Demo',email:'demo@example.test',quantity:'2'};
export default function InputValidation(){
 const [form,setForm]=useState(good),[result,setResult]=useState(null);
 function update(name,value){setForm(prev=>({...prev,[name]:value}));setResult(null);}
 return <section className="jd-lab-panel jd-sec-panel" aria-labelledby="sec-input"><div className="jd-lab-panel-head"><h2 id="sec-input">Input Validation</h2><span className="jd-lab-meta">SECURE CODING</span></div><p className="jd-sec-description">Experimenta con validaciones de formato, tipo, longitud y rango. Los ejemplos nunca se envían.</p>
 <form noValidate onSubmit={e=>{e.preventDefault();setResult(validateDemo(form));}}><div className="jd-sec-stack">{[['name','Nombre ficticio',80],['email','Correo de ejemplo',254],['quantity','Cantidad (1–100)',16]].map(([name,label,max])=><label key={name}>{label}<input value={form[name]} maxLength={max} onChange={e=>update(name,e.target.value)} aria-invalid={Boolean(result?.errors[name])}/>{result?.errors[name]&&<small className="jd-lab-bad">{result.errors[name]}</small>}</label>)}</div><div className="jd-sec-actions"><button type="submit" className="jd-primary">Validar entrada</button><button type="button" className="jd-secondary" onClick={()=>{setForm({name:'123',email:'correo-invalido',quantity:'-1'});setResult(null);}}>Ejemplo inválido</button><button type="button" className="jd-secondary" onClick={()=>{setForm(good);setResult(null);}}>Restaurar</button></div></form>
 {result&&<><p role="status" className={`jd-sec-result ${result.valid?'is-good':'is-bad'}`}>{result.valid?'Datos aceptados por la regla de ejemplo.':'Datos rechazados. Revisa los campos.'}</p>{result.valid&&<pre className="jd-sec-output">{JSON.stringify(result.normalized,null,2)}</pre>}</>}
 <p className="jd-lab-small jd-lab-muted">La validación del cliente no sustituye validación y autorización del servidor, consultas parametrizadas ni codificación contextual de salida.</p></section>;
}
