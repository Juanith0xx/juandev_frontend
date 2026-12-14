import { useEffect, useMemo, useRef, useState } from "react";
import { createLead, getLeadServices } from "../../services/leadService";
import "../../styles/professional-services.css";
import useToast from "../../hooks/useToast";

const INITIAL_FORM = { name: "", company: "", email: "", phone: "", service_type: "", budget_range: "", message: "" };
const BASE_SERVICE_OPTIONS = ["Consulta general", "Oportunidad laboral / colaboración"];
const BUDGET_OPTIONS = [
  ["", "Por definir"],
  ["Menos de $500.000 CLP", "Menos de $500.000"],
  ["$500.000 - $1.000.000 CLP", "$500.000 - $1.000.000"],
  ["$1.000.000 - $2.500.000 CLP", "$1.000.000 - $2.500.000"],
  ["$2.500.000 - $5.000.000 CLP", "$2.500.000 - $5.000.000"],
  ["Más de $5.000.000 CLP", "Más de $5.000.000"],
  ["No aplica / oportunidad laboral", "No aplica / oportunidad laboral"],
];
const TOPICS = [
  ["01", "Proyectos", "Aplicaciones web, plataformas SaaS y soluciones empresariales."],
  ["02", "Asesorías", "Arquitectura, desarrollo, bases de datos e integraciones."],
  ["03", "Colaboraciones", "Equipos de desarrollo y nuevas oportunidades profesionales."],
];
function ContactSection() {
  const { notify } = useToast();
  const [form, setForm] = useState(INITIAL_FORM);
  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [selectedFromServices, setSelectedFromServices] = useState("");
  const sending = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await getLeadServices();
        const list = data?.services || data?.data || data;
        if (active) setServices(Array.isArray(list) ? list.filter(item => item?.name && item.is_active !== false && item.is_published !== false) : []);
      } catch (err) {
        console.error("Error cargando servicios para contacto:", err);
        if (active) setServices([]);
      } finally { if (active) setLoadingServices(false); }
    }
    load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    function preselect(event) {
      if (sending.current || typeof event.detail !== "string" || !event.detail.trim()) return;
      const name = event.detail.trim();
      setSelectedFromServices(name);
      setForm(previous => ({ ...previous, service_type: name }));
      setSuccess(null); setError("");
    }
    window.addEventListener("jd:contact-service", preselect);
    return () => window.removeEventListener("jd:contact-service", preselect);
  }, []);

  const serviceOptions = useMemo(() => [...new Set([...BASE_SERVICE_OPTIONS, ...services.map(item => item.name), selectedFromServices].filter(Boolean))], [services, selectedFromServices]);
  function handleChange(event) { const { name, value } = event.target; setForm(previous => ({ ...previous, [name]: value })); setError(""); }
  async function handleSubmit(event) {
    event.preventDefault();
    if (sending.current) return;
    const validationError = validateForm(form);
    if (validationError) { setError(validationError); notify({ type: "warning", title: "Revisa tus datos", message: validationError, announce: false }); return; }
    sending.current = true; setSubmitting(true); setError("");
    try {
      const data = await createLead({ name: form.name.trim(), company: form.company.trim() || null, email: form.email.trim().toLowerCase(), phone: form.phone.trim() || null, service_type: form.service_type || null, budget_range: form.budget_range || null, message: form.message.trim() });
      if (data?.success === false) throw new Error(data.message || "Solicitud rechazada");
      setSuccess(data || { message: "Tu solicitud fue enviada correctamente." }); setForm(INITIAL_FORM); setSelectedFromServices("");
      notify({ type: "success", title: "Mensaje recibido", message: "Tu consulta fue enviada correctamente.", announce: false });
    } catch (err) { const message = err.response?.data?.message || "No fue posible enviar tu mensaje. Intenta nuevamente."; setError(message); notify({ type: "error", title: "No se pudo enviar", message, announce: false }); }
    finally { sending.current = false; setSubmitting(false); }
  }
  return <section id="contacto" className="jd-pro-section jd-pro-contact" aria-labelledby="jd-contact-title">
    <div className="jd-pro-wrap">
      <div className="jd-pro-index"><span>10 / LET'S CONNECT</span><span>CONTACTO PROFESIONAL</span></div>
      <div className="jd-pro-contact-grid">
        <div className="jd-pro-contact-info">
          <h2 id="jd-contact-title">Construyamos algo <span>extraordinario.</span></h2>
          <p className="jd-pro-intro">¿Tienes un proyecto, una oportunidad laboral o un desafío tecnológico? Cuéntame qué necesitas y revisaremos cómo avanzar.</p>
          <div className="jd-pro-topics">{TOPICS.map(([number, title, description]) => <div key={number} className="jd-pro-topic"><span className="jd-pro-topic-number">{number}</span><div><h3>{title}</h3><p>{description}</p></div></div>)}</div>
          <div className="jd-pro-process"><p className="jd-pro-kicker">QUÉ OCURRE DESPUÉS</p><ol>{["Recibo tu solicitud.", "Reviso el contexto y requerimiento.", "Me contacto contigo para continuar."].map((text, index) => <li key={text}><span>{`0${index + 1}`}</span>{text}</li>)}</ol></div>
          <a href="#asesorias" className="jd-pro-btn theme-btn-secondary">Prefiero agendar una asesoría <span aria-hidden="true">↗</span></a>
        </div>
        <div className="jd-pro-contact-card">
          {success ? <div className="jd-pro-success" role="status"><span className="jd-pro-success-mark" aria-hidden="true">✓</span><p className="jd-pro-kicker">MENSAJE RECIBIDO</p><h3>Gracias por contactarme.</h3><p>{success.message || "Tu solicitud fue enviada correctamente. Revisaré la información y me pondré en contacto contigo."}</p>{success.lead?.id && <p className="jd-pro-state">Estado de la solicitud: Recibida.</p>}<button type="button" className="jd-pro-btn theme-btn-secondary" onClick={() => {setSuccess(null); setError("");}}>Enviar otro mensaje</button></div> : <>
            <p className="jd-pro-kicker">NUEVA CONSULTA / 01</p><h3>Cuéntame sobre tu proyecto.</h3><p className="jd-pro-copy">Completa los datos para iniciar una conversación.</p>
            <form onSubmit={handleSubmit} className="jd-pro-form">
              <fieldset disabled={submitting} className="jd-pro-fieldset jd-pro-form-grid">
                <Field label="Nombre" name="name" value={form.name} onChange={handleChange} placeholder="Tu nombre" autoComplete="name" required />
                <Field label="Empresa (opcional)" name="company" value={form.company} onChange={handleChange} placeholder="Empresa o proyecto" autoComplete="organization" />
                <Field label="Correo electrónico" name="email" type="email" value={form.email} onChange={handleChange} placeholder="correo@ejemplo.cl" autoComplete="email" required />
                <Field label="Teléfono (opcional)" name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="+56 9..." autoComplete="tel" />
                <label className="jd-pro-field jd-pro-full" htmlFor="jd-contact-service">Tipo de consulta<select id="jd-contact-service" name="service_type" className="jd-pro-input theme-input" value={form.service_type} onChange={handleChange}><option value="">{loadingServices ? "Cargando opciones..." : "Selecciona una opción"}</option>{serviceOptions.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                <label className="jd-pro-field jd-pro-full" htmlFor="jd-contact-budget">Presupuesto aproximado<select id="jd-contact-budget" name="budget_range" className="jd-pro-input theme-input" value={form.budget_range} onChange={handleChange}>{BUDGET_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                <label className="jd-pro-field jd-pro-full" htmlFor="jd-contact-message">Proyecto o consulta<textarea id="jd-contact-message" name="message" className="jd-pro-input theme-input" value={form.message} onChange={handleChange} placeholder="Cuéntame qué necesitas desarrollar, mejorar o resolver." rows={5} required /></label>
              </fieldset>
              {error && <p className="jd-pro-error" role="alert">{error}</p>}
              <button type="submit" className="jd-pro-btn jd-pro-submit theme-btn-accent" disabled={submitting} aria-busy={submitting}>{submitting ? "Enviando..." : "Enviar mensaje"}<span aria-hidden="true">↗</span></button>
              <p className="jd-pro-fine">Los datos serán utilizados únicamente para responder a tu solicitud.</p>
            </form>
          </>}
        </div>
      </div>
    </div>
  </section>;
}
function Field({ name, label, type = "text", ...props }) { return <label className="jd-pro-field" htmlFor={`jd-contact-${name}`}>{label}<input id={`jd-contact-${name}`} name={name} type={type} className="jd-pro-input theme-input" {...props} /></label>; }
function validateForm(form) { if (!form.name.trim()) return "Ingresa tu nombre."; if (!form.email.trim()) return "Ingresa tu correo electrónico."; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Ingresa un correo electrónico válido."; if (!form.message.trim()) return "Cuéntame brevemente sobre tu proyecto o consulta."; return null; }
export default ContactSection;
