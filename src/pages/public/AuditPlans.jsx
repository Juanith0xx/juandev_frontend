import { useEffect, useState } from "react";
import api from "../../api/axios";
import { auditPlans, features } from "../../services/auditPlans";
import { formatMoney } from "../../utils/formatMoney";

export default function AuditPlans() {
  const [plans,setPlans] = useState([]);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/quote-catalog/audit-plans",{signal:controller.signal})
      .then(({data})=>setPlans(data.filter(row=>auditPlans[row.template_key])))
      .catch(()=>setPlans([]));
    return ()=>controller.abort();
  },[]);
  if (!plans.length) return null;
  return <section id="auditorias" className="audit-plans" aria-labelledby="audit-title">
    <h3 id="audit-title">Auditoría de sitio web</h3>
    <p>Descubre qué dificulta la navegación de tus clientes y qué conviene mejorar primero.</p>
    <div>{plans.map(row=>{
      const plan = auditPlans[row.template_key];
      return <article key={row.template_key} className="jd-pro-card">
        <h4>{row.name}</h4>
        <strong>{formatMoney(row.rate,"UF")}</strong>
        <ul>{features(plan).map(text=><li key={text}>{text}</li>)}</ul>
        <a className="jd-pro-btn theme-btn-accent" href="#contacto"
          aria-label={"Solicitar " + row.name}
          onClick={()=>window.dispatchEvent(new CustomEvent("jd:contact-service",{detail:row.name}))}>Solicitar auditoría ↗</a>
      </article>;
    })}</div>
    <small>La implementación de las mejoras se cotiza por separado.</small>
  </section>;
}
