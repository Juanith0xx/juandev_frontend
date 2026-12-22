import AuditPlans from "./AuditPlans";
import { useEffect, useMemo, useState } from "react";
import { getPublicServices } from "../../services/servicesService";
import "../../styles/professional-services.css";

function ServicesSection() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await getPublicServices();
        const list = data?.services || data?.data || data;
        if (!Array.isArray(list)) throw new Error("Respuesta de servicios inválida");
        if (active) setServices(list.filter(item => item && item.is_active !== false && item.is_published !== false));
      } catch (err) {
        console.error("Error cargando servicios:", err);
        if (active) setError("No fue posible cargar los servicios.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [attempt]);

  const ordered = useMemo(() => [...services].sort((a, b) => order(a) - order(b)), [services]);
  return (
    <section id="servicios" className="jd-pro-section jd-pro-services" aria-labelledby="jd-services-title">
      <div className="jd-pro-wrap">
        <div className="jd-pro-index"><span>07 / ENGINEERING SOLUTIONS</span><span>SERVICIOS PROFESIONALES</span></div>
        <header className="jd-pro-header">
          <h2 id="jd-services-title">Soluciones que generan <span>valor real.</span></h2>
          <p>Desde el desarrollo de plataformas empresariales hasta integraciones y asesoría técnica. Cada solución parte de una necesidad concreta.</p>
        </header>
        {loading ? <div className="jd-pro-grid" role="status" aria-label="Cargando servicios">{[1, 2, 3].map(n => <div key={n} className="jd-pro-skeleton" />)}</div> : error ? <div className="jd-pro-state" role="alert"><p>{error}</p><button type="button" className="jd-pro-btn theme-btn-secondary" onClick={() => setAttempt(n => n + 1)}>Reintentar</button></div> : ordered.length === 0 ? <p className="jd-pro-state">Próximamente se publicarán los servicios disponibles.</p> : (
          <div className="jd-pro-grid">{ordered.map((service, index) => <ServiceCard key={service.id || `${service.name}-${index}`} service={service} index={index} />)}</div>
        )}
        <AuditPlans />
        <div className="jd-pro-cta">
          <div><p className="jd-pro-kicker">NEXT PROJECT</p><h3>Conversemos sobre lo que necesitas construir.</h3><p>Podemos revisar tu idea y definir una solución adecuada a tus objetivos.</p></div>
          <div className="jd-pro-actions"><a href="#contacto" className="jd-pro-btn theme-btn-accent">Iniciar conversación <span aria-hidden="true">↗</span></a><a href="#asesorias" className="jd-pro-btn theme-btn-secondary">Agendar asesoría <span aria-hidden="true">↗</span></a></div>
        </div>
      </div>
    </section>
  );
}
function ServiceCard({ service, index }) {
  const name = service.name || service.title || "Servicio";
  const description = service.description || service.short_description || service.summary;
  const features = normalizeFeatures(service.features || service.items || service.includes);
  const price = service.hourly_rate ?? service.price ?? service.base_price;
  const amount = formatPrice(price, service.currency);
  const unit = service.price_unit || service.billing_unit || (service.hourly_rate != null ? "hora" : "");
  return <article className="jd-pro-card jd-pro-service-card">
    <div className="jd-pro-card-top"><ServiceIcon name={name} /><span className="jd-pro-kicker">/{String(index + 1).padStart(2, "0")}</span></div>
    <h3>{name}</h3>
    {description && <p className="jd-pro-copy">{description}</p>}
    {features.length > 0 && <ul className="jd-pro-tags">{features.map((feature, i) => <li key={`${feature}-${i}`}>{feature}</li>)}</ul>}
    {amount && <p className="jd-pro-price">Desde <strong>{amount}</strong>{unit ? ` / ${unit}` : ""}</p>}
    <a href="#contacto" className="jd-pro-service-link theme-link" onClick={() => window.dispatchEvent(new CustomEvent("jd:contact-service", { detail: name }))}>Consultar servicio <span aria-hidden="true">↗</span></a>
  </article>;
}
function ServiceIcon({ name }) {
  const text = name.toLowerCase();
  const path = /arquitect|integraci|sistema/.test(text) ? <><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/><path d="M9 6h9v9M6 9v9h9"/></> : /cloud|infra|hosting|devops/.test(text) ? <path d="M7 18h11a4 4 0 0 0 .6-8 6 6 0 0 0-11.4 1A3.5 3.5 0 0 0 7 18Z"/> : /móvil|movil|mobile/.test(text) ? <><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></> : /inteligencia|automat|\bai\b|\bia\b/.test(text) ? <><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/><circle cx="12" cy="12" r="5"/></> : /asesor|consult|auditor|seguridad/.test(text) ? <><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/><path d="m9 12 2 2 4-4"/></> : <path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 4l-4 16"/>;
  return <span className="jd-pro-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{path}</svg></span>;
}
function order(item) { const n = Number(item.display_order ?? item.sort_order ?? item.order ?? 999); return Number.isFinite(n) ? n : 999; }
function normalizeFeatures(value) {
  const list = Array.isArray(value) ? value : typeof value === "string" ? value.split(/[,;\n]/) : [];
  return [...new Set(list.map(item => typeof item === "string" ? item.trim() : item?.name || item?.label || item?.title || "").filter(item => typeof item === "string" && item.trim()))];
}
function formatPrice(value, currency = "CLP") {
  if (value == null || value === "" || !Number.isFinite(Number(value)) || Number(value) < 0) return null;
  try { return new Intl.NumberFormat("es-CL", { style: "currency", currency: currency || "CLP" }).format(Number(value)); } catch { return null; }
}
export default ServicesSection;
