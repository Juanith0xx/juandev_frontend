import { useTheme } from "../../context/ThemeContext";
import { useEffect, useRef, useState } from "react";
import api from "../../api/axios";
import NavIcon from "../../components/public/NavIcon";

export default function QuoteEmail({quote, sender, signature, total, report, portal, onClose, onPreview}) {
  const {theme} = useTheme();
  const dialog = useRef(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const type = portal?.kind || report?.kind || (quote.proposal ? "Propuesta comercial" : "Cotización");
  const greeting = quote.proposal?.contact?.trim() ? `Hola, ${quote.proposal.contact.trim()}:` : "Hola,";
  const body = portal ? `Hola, ${quote.client.trim()}:

Te comparto el acceso al proyecto «${portal.name}». Podrás consultar su avance, entregables y pagos${portal.pdf?" y descargar el informe":""}.

El enlace es privado y vence el ${portal.expires}. Por favor, no lo reenvíes.

Saludos cordiales,` : report ? `Hola, ${quote.client.trim()}:

Adjunto el ${type.toLowerCase()} del proyecto «${report.name}». El avance registrado es del ${report.progress} %. En el documento encontrarás el detalle de las etapas y las recomendaciones disponibles.

Quedo atento a tus consultas.

Saludos cordiales,` : `${greeting}

Adjunto la ${type.toLowerCase()} para ${quote.client.trim()}. En el PDF encontrarás el detalle de los servicios, la inversión y las condiciones de pago.

Si tienes alguna consulta o quieres coordinar una reunión, puedes responder a este correo.

Saludos cordiales,`;

  useEffect(() => { dialog.current.showModal(); }, []);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const action = event.nativeEvent.submitter?.value || "preview";
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const payload = {...quote, ...fields, theme};
    setError("");
    setBusy(action);
    try {
      if (action === "send") {
        if(portal?.local)return;
        const {data} = portal
          ? await api.post("/commercial-projects/"+portal.id+"/portal/email",{...fields,theme,origin:location.origin,token:portal.token})
          : report
          ? await api.post(report.url+"/email",{...fields,theme,revision:report.revision})
          : await api.post("/quotes/email", payload);
        onClose(fields.email,data.saved,data);
      } else {
        const {data} = report
          ? await api.get(report.url,{responseType:"blob",params:{revision:report.revision}})
          : await api.post("/quotes/pdf", payload, {responseType:"blob"});
        onPreview(URL.createObjectURL(data));
      }
    } catch (err) {
      let detail = err.response?.data;
      if (detail instanceof Blob) detail = await detail.text().then(JSON.parse).catch(()=>null);
      setError(detail?.message || ((report||portal) && action==="send" ? "Revisa Enviados en Gmail antes de reintentar. No se pudo confirmar el envío." : "No se pudo confirmar la operación. Revisa tu conexión."));
    } finally {
      setBusy("");
    }
  }

  return <dialog ref={dialog} className="quote-catalog quote-email" aria-labelledby="mail-title"
    onCancel={e=>{e.preventDefault(); if (!busy) onClose();}}>
    <form className="quote" onSubmit={submit}>
      <div className="quote-head">
        <h2 id="mail-title"><NavIcon name="mail"/>Enviar por correo</h2>
        <button type="button" aria-label="Cerrar" disabled={!!busy} onClick={()=>onClose()}><NavIcon name="close"/></button>
      </div>
      {sender && <p>De · Juan Estay &lt;{sender}&gt;</p>}
      <label>Para<input type="email" name="email" required maxLength={100} defaultValue={quote.email} placeholder="cliente@empresa.cl"/></label>
      <label>Asunto<input name="subject" required maxLength={150} defaultValue={`${type} ${quote.ref} | JUAN.DEV`}/></label>
      <label>Mensaje<textarea name="body" required maxLength={4000} rows={9} defaultValue={body}/></label>
      {signature && <section aria-label="Firma automática" className="quote-signature">
        <svg viewBox="0 0 40 40" className="jd-brand-mark" aria-label="JUAN.DEV" role="img">
          <use href="/juan-dev.svg#mark"/>
        </svg>
        <div>
          <strong>{signature.name}</strong>
          <span>{signature.role}</span>
          <a href={"mailto:"+signature.email}><b>✉</b> {signature.email}</a>
          <a href={"tel:"+signature.phone.replaceAll(" ","")}><b>☎</b> {signature.phone}</a>
          <nav aria-label="Perfiles profesionales">
            {[["LinkedIn",signature.linkedin,"linkedin"],["GitHub",signature.github,"github"]].map(
              ([label,url,icon]) => url && <a key={label} href={url} target="_blank" rel="noreferrer">
                <img src={`/${icon}-${theme}.png`} alt="" width="16" height="16"/>{label}
              </a>
            )}
          </nav>
        </div>
        <a className="signature-qr" href={signature.portfolio} target="_blank" rel="noreferrer">
          <img src="/portfolio-qr.png" alt="QR del portafolio" width="111" height="111"/>
          Ver portafolio
        </a>
      </section>}
      {portal?<div className="quote-template">
        <div><b>Acceso privado · {quote.ref}</b><p>{portal.local?"Solo vista previa en local. Envío disponible al publicar.":"El mensaje incluirá el botón para abrir el portal."}</p></div>
        <a href={portal.link} target="_blank" rel="noreferrer">Ver portal</a>
      </div>:<div className="quote-template">
        <div><b>{report?"Informe-":""}{quote.ref}.pdf</b><p>{quote.client} · {total}</p></div>
        <button type="submit" value="preview" disabled={!!busy}>{busy === "preview" ? "Generando…" : "Ver PDF"}</button>
      </div>}
      {error && <p role="alert">{error}</p>}
      <div className="quote-head">
        <button type="button" disabled={!!busy} onClick={()=>onClose()}>Cancelar</button>
        <button type="submit" value="send" className="theme-btn-primary" disabled={!!busy||portal?.local}>
          <NavIcon name="mail" size={17}/>{busy === "send" ? "Enviando…" : "Enviar correo"}
        </button>
      </div>
    </form>
  </dialog>;
}
