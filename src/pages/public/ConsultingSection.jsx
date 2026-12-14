import { useEffect, useState, useRef } from "react";
import { createConsultingBooking, getConsultingAvailability, getConsultingServices } from "../../services/consultingService";
import "../../styles/professional-services.css";
import useToast from "../../hooks/useToast";
import BottomSheet from "../../components/ui/BottomSheet";

const INITIAL_FORM = { client_name: "", client_email: "", client_phone: "", company_name: "", client_message: "" };
const STEPS = ["Asesoría", "Fecha y horario", "Tus datos", "Solicitud"];

function ConsultingSection() {
  const { notify } = useToast();
  const [reviewOpen, setReviewOpen] = useState(false);
  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [serviceId, setServiceId] = useState("");
  const [duration, setDuration] = useState(0);
  const [date, setDate] = useState("");
  const [availabilityState, setAvailabilityState] = useState(null);
  const [slot, setSlot] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const submittingRef = useRef(false);
  const service = services.find(item => String(item.id) === serviceId);
  const durations = durationOptions(service);
  const requestKey = serviceId && duration && date && date >= todayInChile() ? JSON.stringify([serviceId, duration, date, refresh]) : "";
  const current = requestKey && availabilityState?.key === requestKey ? availabilityState : null;
  const availability = current?.data;
  const slots = Array.isArray(availability?.slots) ? availability.slots.filter(item => item?.start_time && item?.end_time) : [];
  const validSlot = slot?.key === requestKey ? slots.find(item => item.start_time === slot.start_time && item.end_time === slot.end_time) : null;
  const loadingAvailability = Boolean(requestKey && !current);
  const step = success ? 4 : validSlot ? 3 : service ? 2 : 1;
  const currency = availability?.service?.currency || service?.currency || "CLP";

  useEffect(() => {
    let active = true;
    async function load() {
      setLoadingServices(true);
      setServicesError("");
      try {
        const data = await getConsultingServices();
        const list = data?.consulting_services || data?.services || data?.data || data;
        if (!Array.isArray(list)) throw new Error("Respuesta de asesorías inválida");
        if (active) setServices(list.filter(item => item?.id != null && item.is_active !== false));
      } catch (err) {
        console.error("Error cargando asesorías:", err);
        if (active) setServicesError("No fue posible cargar las asesorías disponibles.");
      } finally { if (active) setLoadingServices(false); }
    }
    load();
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => {
    if (!requestKey) return undefined;
    let active = true;
    async function load() {
      try {
        const data = await getConsultingAvailability({ consultingServiceId: serviceId, date, durationMinutes: Number(duration) });
        const result = data?.availability || data?.data || data;
        if (!result || !Array.isArray(result.slots)) throw new Error("Respuesta de disponibilidad inválida");
        if (active) setAvailabilityState({ key: requestKey, data: result });
      } catch (err) {
        if (active) {
          const message = err.response?.data?.message || "No fue posible consultar la disponibilidad.";
          setAvailabilityState({ key: requestKey, error: message });
          if (!success) notify({ type: "error", title: "Disponibilidad no consultada", message, announce: false });
        }
      }
    }
    load();
    return () => { active = false; };
  }, [requestKey, serviceId, date, duration, notify, success]);

  function selectService(item) {
    setServiceId(String(item.id)); setDuration(durationOptions(item)[0] || 0); setSlot(null); setError(""); setRefresh(n => n + 1);
  }
  function changeDuration(value) { setDuration(value); setSlot(null); setError(""); setRefresh(n => n + 1); }
  function changeDate(value) { setDate(value); setSlot(null); setError(""); setRefresh(n => n + 1); }
  function handleChange(event) { const { name, value } = event.target; setForm(previous => ({ ...previous, [name]: value })); setError(""); }
  function reset() { setSuccess(null); setDate(""); setSlot(null); setError(""); setForm(INITIAL_FORM); setRefresh(n => n + 1); }
  function validateBooking() {
    if (!service || !validSlot || loadingAvailability || date < todayInChile()) return "Selecciona una asesoría, fecha y horario disponibles.";
    if (!form.client_name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.client_email.trim())) return "Ingresa tu nombre y un correo válido.";
    return "";
  }
  function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current || success) return;
    const validation = validateBooking();
    if (validation) { setError(validation); notify({ type: "warning", title: "Revisa tu solicitud", message: validation, announce: false }); return; }
    setError(""); setReviewOpen(true);
  }
  async function confirmBooking() {
    if (submittingRef.current || success) return;
    const validation = validateBooking();
    setReviewOpen(false);
    if (validation) { setError(validation); notify({ type: "warning", title: "Revisa tu solicitud", message: validation, announce: false }); return; }
    submittingRef.current = true; setSubmitting(true); setError("");
    try {
      const data = await createConsultingBooking({ consulting_service_id: service.id, client_name: form.client_name.trim(), client_email: form.client_email.trim().toLowerCase(), client_phone: form.client_phone.trim() || null, company_name: form.company_name.trim() || null, booking_date: date, start_time: validSlot.start_time, duration_minutes: Number(duration), client_message: form.client_message.trim() || null });
      if (data?.success === false) throw new Error(data.message || "Solicitud rechazada");
      setSuccess({ message: data?.message || "Tu solicitud fue recibida y está pendiente de confirmación.", service: service.name, date, slot: validSlot, duration });
      setForm(INITIAL_FORM); setSlot(null); setRefresh(n => n + 1);
      notify({ type: "success", title: "Solicitud recibida", message: "Tu asesoría queda pendiente de confirmación.", announce: false });
    } catch (err) {
      const conflict = err.response?.status === 409;
      const message = err.response?.data?.message || (conflict ? "El horario ya no está disponible. Selecciona otro." : "No fue posible enviar la solicitud. Intenta nuevamente.");
      setError(message);
      notify({ type: conflict ? "warning" : "error", title: conflict ? "Horario no disponible" : "No se pudo enviar la solicitud", message, announce: false });
      if (conflict) { setSlot(null); setRefresh(n => n + 1); }
    } finally { submittingRef.current = false; setSubmitting(false); }
  }

  return <section id="asesorias" className="jd-pro-section jd-pro-consulting" aria-labelledby="jd-consulting-title">
    <div className="jd-pro-wrap">
      <div className="jd-pro-index"><span>08 / TECHNICAL CONSULTING</span><span>ASESORÍAS ESPECIALIZADAS</span></div>
      <header className="jd-pro-header"><h2 id="jd-consulting-title">Tomemos mejores <span>decisiones tecnológicas.</span></h2><p>Reserva un espacio para revisar arquitectura, desarrollo, integraciones, bases de datos o decisiones técnicas de tu proyecto.</p></header>
      <div className="jd-pro-booking">
        <ol className="jd-pro-stepper" aria-label="Progreso de solicitud">{STEPS.map((label, index) => <li key={label} className={step === index + 1 ? "is-current" : step > index + 1 ? "is-done" : ""} aria-current={step === index + 1 ? "step" : undefined}><span>{step > index + 1 ? "✓" : `0${index + 1}`}</span><span>{label}</span></li>)}</ol>
        <div className="jd-pro-booking-grid">
          <div className="jd-pro-booking-select">
            <h3>Selecciona tu asesoría</h3><p className="jd-pro-copy">Elige el servicio, duración y horario que se adapten a tu necesidad.</p>
            <fieldset className="jd-pro-fieldset" disabled={submitting || Boolean(success)}><legend className="jd-pro-kicker">01 / SERVICIO</legend>
              {loadingServices ? <p role="status" className="jd-pro-state">Cargando asesorías...</p> : servicesError ? <div role="alert" className="jd-pro-state"><p>{servicesError}</p><button type="button" className="jd-pro-btn theme-btn-secondary" onClick={() => setAttempt(n => n + 1)}>Reintentar</button></div> : services.length === 0 ? <p className="jd-pro-state">No hay asesorías publicadas.</p> : <div className="jd-pro-options">{services.map(item => <button key={item.id} type="button" className="jd-pro-choice jd-pro-consult-option" aria-pressed={String(item.id) === serviceId} onClick={() => selectService(item)}><span><strong>{item.name}</strong>{item.short_description && <small>{item.short_description}</small>}</span>{item.hourly_rate != null && <span className="jd-pro-rate">{formatMoney(item.hourly_rate, item.currency)} / h</span>}</button>)}</div>}
              {service && <><div className="jd-pro-substep"><p className="jd-pro-kicker">02 / DURACIÓN</p><div className="jd-pro-choice-row">{durations.map(value => <button key={value} type="button" className="jd-pro-choice" aria-pressed={duration === value} onClick={() => changeDuration(value)}>{formatDuration(value)}</button>)}</div></div>
              <div className="jd-pro-substep"><label className="jd-pro-kicker" htmlFor="jd-booking-date">03 / FECHA</label><input id="jd-booking-date" type="date" className="jd-pro-input theme-input" min={todayInChile()} value={date} onChange={event => changeDate(event.target.value)} /></div>
              {date && <div className="jd-pro-substep"><p className="jd-pro-kicker">04 / HORARIO</p>{date < todayInChile() ? <p role="alert" className="jd-pro-state">Selecciona una fecha a partir de hoy.</p> : loadingAvailability ? <p role="status" className="jd-pro-state">Consultando disponibilidad...</p> : current?.error ? <div role="alert" className="jd-pro-state"><p>{current.error}</p><button type="button" className="jd-pro-btn theme-btn-secondary" onClick={() => setRefresh(n => n + 1)}>Reintentar</button></div> : slots.length ? <div className="jd-pro-slots">{slots.map(item => <button key={`${item.start_time}-${item.end_time}`} type="button" className="jd-pro-choice" aria-pressed={validSlot?.start_time === item.start_time && validSlot?.end_time === item.end_time} onClick={() => {setSlot({ ...item, key: requestKey }); setError("");}}>{item.start_time}</button>)}</div> : <p className="jd-pro-state">No hay horarios disponibles para esta fecha.</p>}</div>}
              {availability && <div className="jd-pro-estimate"><div><small>Valor estimado</small><strong>{formatMoney(availability.total_amount, currency)}</strong></div><div><small>Zona horaria</small><span>{availability.timezone || "America/Santiago"}</span></div></div>}</>}
            </fieldset>
          </div>
          <div className="jd-pro-booking-form">
            {success ? <div className="jd-pro-success" role="status"><span aria-hidden="true" className="jd-pro-success-mark">✓</span><p className="jd-pro-kicker">SOLICITUD RECIBIDA</p><h3>Solicitud enviada.</h3><p>{success.message}</p><dl className="jd-pro-summary"><div><dt>Asesoría</dt><dd>{success.service}</dd></div><div><dt>Fecha</dt><dd>{formatDate(success.date)}</dd></div><div><dt>Horario</dt><dd>{success.slot.start_time} – {success.slot.end_time}</dd></div><div><dt>Estado</dt><dd>Pendiente de confirmación</dd></div></dl><button type="button" className="jd-pro-btn theme-btn-secondary" onClick={reset}>Solicitar otra asesoría</button></div> : <><p className="jd-pro-kicker">05 / TUS DATOS</p><h3>Completa tu solicitud.</h3><p className="jd-pro-copy">La reunión quedará pendiente de confirmación. No se agenda automáticamente.</p><form className="jd-pro-form" onSubmit={handleSubmit}>
              <fieldset disabled={submitting} className="jd-pro-fieldset jd-pro-form-grid">
                <Field label="Nombre" name="client_name" value={form.client_name} onChange={handleChange} autoComplete="name" required />
                <Field label="Correo electrónico" name="client_email" type="email" value={form.client_email} onChange={handleChange} autoComplete="email" required />
                <Field label="Teléfono (opcional)" name="client_phone" type="tel" value={form.client_phone} onChange={handleChange} autoComplete="tel" />
                <Field label="Empresa (opcional)" name="company_name" value={form.company_name} onChange={handleChange} autoComplete="organization" />
                <label className="jd-pro-field jd-pro-full">¿Qué necesitas revisar?<textarea name="client_message" rows={5} className="jd-pro-input theme-input" value={form.client_message} onChange={handleChange} placeholder="Cuéntame brevemente sobre tu proyecto o problema." /></label>
              </fieldset>
              {validSlot && <dl className="jd-pro-summary"><div><dt>Asesoría</dt><dd>{service.name}</dd></div><div><dt>Fecha</dt><dd>{formatDate(date)}</dd></div><div><dt>Horario</dt><dd>{validSlot.start_time} – {validSlot.end_time}</dd></div><div><dt>Duración</dt><dd>{formatDuration(duration)}</dd></div><div><dt>Total estimado</dt><dd>{formatMoney(availability?.total_amount, currency)}</dd></div></dl>}
              {error && <p role="alert" className="jd-pro-error">{error}</p>}
              <button className="jd-pro-btn jd-pro-submit theme-btn-accent" type="submit" disabled={submitting || !validSlot || loadingAvailability} aria-busy={submitting}>{submitting ? "Enviando solicitud..." : "Revisar solicitud"}<span aria-hidden="true">↗</span></button><p className="jd-pro-fine">Enviar la solicitud no confirma automáticamente la reunión.</p>
            </form></>}
          </div>
        </div>
      </div>
    </div>
    {reviewOpen && <BottomSheet labelledBy="jd-review-booking-title" onClose={() => setReviewOpen(false)}>
      <div className="jd-feedback-header"><div><p className="jd-feedback-kicker">TECHNICAL CONSULTING / REVIEW</p><h2 id="jd-review-booking-title">Resumen de asesoría</h2></div><button type="button" className="jd-feedback-close" aria-label="Cerrar resumen" onClick={() => setReviewOpen(false)}>×</button></div>
      <div className="jd-feedback-content">
        <p>Revisa los datos antes de enviar la solicitud. La reunión quedará pendiente de confirmación.</p>
        {validSlot && service ? <dl className="jd-feedback-summary">
          <div><dt>Servicio</dt><dd>{service.name}</dd></div><div><dt>Fecha</dt><dd>{formatDate(date)}</dd></div>
          <div><dt>Horario</dt><dd>{validSlot.start_time} – {validSlot.end_time}</dd></div><div><dt>Duración</dt><dd>{formatDuration(duration)}</dd></div>
          <div><dt>Zona horaria</dt><dd>{availability?.timezone || "America/Santiago"}</dd></div>
          <div><dt>Correo</dt><dd>{form.client_email.trim()}</dd></div><div className="jd-feedback-total"><dt>Total estimado</dt><dd>{formatMoney(availability?.total_amount, currency)}</dd></div>
        </dl> : <p role="alert">La disponibilidad cambió. Vuelve a seleccionar un horario.</p>}
        <div className="jd-feedback-actions"><button type="button" className="jd-secondary" onClick={() => setReviewOpen(false)}>Volver a editar</button><button type="button" className="jd-primary" onClick={confirmBooking} disabled={!validSlot || submitting || loadingAvailability}>Confirmar solicitud <span aria-hidden="true">↗</span></button></div>
      </div>
    </BottomSheet>}
  </section>;
}
function Field({ label, name, type = "text", ...props }) { return <label className="jd-pro-field" htmlFor={`jd-booking-${name}`}>{label}<input className="jd-pro-input theme-input" id={`jd-booking-${name}`} name={name} type={type} {...props} /></label>; }
function durationOptions(service) { if (!service) return []; const minimum = Number(service.minimum_duration_minutes) || 60; const increment = Number(service.billing_increment_minutes) || 60; if (!Number.isInteger(minimum) || minimum < 1 || !Number.isInteger(increment) || increment < 1) return []; return Array.from({ length: 4 }, (_, i) => minimum + i * increment).filter(n => n <= 480); }
function todayInChile() { const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()); const get = type => parts.find(item => item.type === type)?.value; return `${get("year")}-${get("month")}-${get("day")}`; }
function formatDate(date) { if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return "—"; const value = new Date(`${date}T12:00:00Z`); return Number.isNaN(value.getTime()) ? "—" : new Intl.DateTimeFormat("es-CL", { day: "2-digit", month: "long", year: "numeric", timeZone: "America/Santiago" }).format(value); }
function formatDuration(minutes) { if (!minutes) return "—"; if (minutes < 60) return `${minutes} min`; const hours = Math.floor(minutes / 60); const remainder = minutes % 60; return remainder ? `${hours} h ${remainder} min` : `${hours} ${hours === 1 ? "hora" : "horas"}`; }
function formatMoney(value, currency = "CLP") { if (value == null || value === "" || !Number.isFinite(Number(value))) return "—"; try { return new Intl.NumberFormat("es-CL", { style: "currency", currency: currency || "CLP" }).format(Number(value)); } catch { return "—"; } }
export default ConsultingSection;
