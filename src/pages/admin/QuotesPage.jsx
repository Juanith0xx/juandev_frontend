import QuoteTax from "./QuoteTax";
import {taxSummary} from "../../utils/quoteTax";
import {useLocation} from "react-router-dom";
import QuoteHistory from "./QuoteHistory";
import QuoteEmail from "./QuoteEmail";
import { auditPlans } from "../../services/auditPlans";
import ProposalEditor, { proposalTemplate } from "./ProposalEditor";
import QuotePricing, { initialPricing, plans } from "./QuotePricing";
import { calculate } from "../../utils/quoteMath";
import { priceIn, ufLabel } from "../../utils/quoteCurrency";
import QuoteCatalog from "./QuoteCatalog";
import { audit, auditPackage, modernization } from "../../services/quoteTemplates";
import { useEffect, useRef, useState } from "react";
import NavIcon from "../../components/public/NavIcon";
import api from "../../api/axios";
import { getAdminConsultingServices } from "../../services/consultingServicesAdminService";
import { formatMoney } from "../../utils/formatMoney";
import "../../styles/quotes.css";

const blank = () => ({ name: "", unit: "fixed", qty: 1, rate: "" });
const reference = () => "COT-" + Date.now().toString(36).toUpperCase();

function emailTotal(quote,current,total) {
  const amounts=quote.historyId ? quote.breakdown : current;
  if(!quote.tax || !amounts) return formatMoney(Number(quote.historyTotal ?? total),quote.currency);
  const net=amounts.label+" "+formatMoney(amounts.net);
  return quote.tax.kind==="exempt" ? net : net+" · "+amounts.grossLabel+" "+formatMoney(amounts.gross);
}

export default function QuotesPage() {
  const location=useLocation();
  const {contact,quoteRef} = location.state || {};
  const [historyOpen,setHistoryOpen] = useState(Boolean(quoteRef || location.state?.openHistory));
  useEffect(()=>{if(quoteRef)setHistoryOpen(true)},[location.key,quoteRef]);
  const form = useRef(null);
  useEffect(()=>{
    if (contact) {
      form.current.elements.namedItem("client").value=contact.name;
      form.current.elements.namedItem("phone").value=contact.phone || "";
    }
  },[contact]);
  function copyQuote(q,edit) {
    form.current.elements.namedItem("client").value = q.client;
    form.current.elements.namedItem("days").value = q.days;
    form.current.elements.namedItem("phone").value = q.phone || "";
    setRecipient(q.email || "");
    setCurrency(q.currency);
    setTax(q.tax);
    setItems(q.items);
    setNotes(q.notes);
    setPricing({rates:q.percentages ?? initialPricing.rates, payments:q.payments ?? [],
      plan:q.plan ?? initialPricing.plan, costs:q.costs ?? initialPricing.costs});
    setDetailed(Boolean(q.proposal));
    setProposal(q.proposal || proposalTemplate);
    setRef(edit ? q.ref : reference());
    setMessage(edit ? "Editando una nueva versión de " + q.ref : "Copia creada. Revisa los valores antes de guardar.");
    setHistoryOpen(false);
  }
  const [detailed,setDetailed] = useState(false);
  const [proposal,setProposal] = useState(proposalTemplate);
  const [outgoing,setOutgoing] = useState(null);
  const [recipient,setRecipient] = useState(contact?.email || "");
  const [historyRef,setHistoryRef] = useState("");
  const [preview,setPreview] = useState("");
  const viewer = useRef(null);
  useEffect(() => {
    if (!preview) return;
    viewer.current.showModal();
    return () => URL.revokeObjectURL(preview);
  },[preview]);
  const dialog = useRef(null);
  const [catalog, setCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState(false);
  const templates = [
    {key:"modernization", title:"Modernización web", scope:"Hasta 12 páginas", proposal:proposalTemplate, notes:modernization.notes},
    {key:"audit", title:"Auditoría personalizada", scope:"Hasta 10 páginas públicas", ...audit},
  ];
  function loadCatalog() {
    setCatalogError(false);
    api.get("/quote-catalog").then(({data}) => setCatalog(data)).catch(() => setCatalogError(true));
  }
  function updateCatalog(row) {
    setCatalog(rows => rows.some(item => item.id === row.id)
      ? rows.map(item => item.id === row.id ? row : item) : [row, ...rows]);
  }
  const [services, setServices] = useState([]);
  const [uf, setUF] = useState(null);
  const [ufFailed, setUFFailed] = useState(false);
  function loadUF() {
    setUFFailed(false);
    api.get("/quote-catalog/uf").then(({data}) => setUF(data)).catch(() => setUFFailed(true));
  }
  const [correo, setCorreo] = useState({});
  const mail = correo.mail;
  function refreshMail() {
    api.get("/quotes/status").then(({data}) => setCorreo(data))
      .catch(() => setMessage("No se pudo consultar el estado del correo."));
  }
  async function manageMail() {
    if (correo.connected && !window.confirm("¿Quitar el acceso de Gmail guardado en el portafolio?")) return;
    const tab = correo.connected ? null : window.open("about:blank","_blank");
    if (!correo.connected && !tab) return setMessage("Permite abrir otra pestaña para conectar Gmail.");
    setBusy(true);
    try {
      if (tab) {
        tab.opener = null;
        const {data} = await api.post("/quotes/gmail/connect");
        tab.location.replace(data.url);
      } else {
        await api.delete("/quotes/gmail");
        refreshMail();
      }
    } catch {
      tab?.close();
      setMessage("No se pudo actualizar la conexión de Gmail.");
    } finally {
      setBusy(false);
    }
  }
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [ref, setRef] = useState(reference);
  const [tax,setTax]=useState();
  const [pricing,setPricing] = useState(initialPricing);
  const [notes, setNotes] = useState("");
  const [currency, setCurrency] = useState("UF");
  const [items, setItems] = useState(() => [blank()]);
  useEffect(() => {
    loadCatalog();
    loadUF();
    refreshMail();
    window.addEventListener("focus",refreshMail);
    getAdminConsultingServices().then(data => setServices(data.consulting_services || []))
      .catch(() => setMessage("No se cargaron las asesorías. Puedes ingresar servicios manualmente."));
    return () => window.removeEventListener("focus",refreshMail);
  }, []);

  const asItem = row => ({
    name: row.name, unit: row.unit, qty: 1, rate: priceIn(row, currency, uf),
    base: {currency:row.currency, rate:row.rate == null ? "" : Number(row.rate)},
  });
  useEffect(() => {
    if (!uf) return;
    const date = new Intl.DateTimeFormat("sv-SE", {timeZone:"America/Santiago"});
    function refresh() {
      if (date.format(new Date()) !== uf.date) {
        setUF(null);
        loadUF();
      }
    }
    const timer = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [uf]);

  const factor = currency === "UF" ? 100 : 1;
  const subtotal = item => Math.round(Math.round(item.rate * factor) * Math.round(item.qty * 100) / 100);
  const base = items.reduce((sum, item) => sum + subtotal(item), 0);
  const percentages = pricing.rates.map(Number);
  const payments = pricing.payments.map(m => ({name:m.name,percent:Number(m.percent)}));
  const valid = !payments.length || payments.reduce((sum,m)=>sum+Math.round(m.percent*100),0) === 10000;
  const result = calculate(base,percentages,payments);
  const config=tax?.kind==="fees" ? {...tax,years:Array.from({length:payments.length||1},(_,i)=>tax.years[i]??tax.years.at(-1))} : tax;
  const breakdown=valid ? taxSummary(result,config) : null;
  const total = result.total / factor;
  const money = amount => formatMoney(amount/factor,currency);
  function patch(index, changes) {
    setItems(items.map((item, i) => i === index ? {...item, ...changes} : item));
  }
  const pending = items.some(i => i.rate === "" || i.qty === "");
  function applyTemplate(template, rows) {
    if ((proposal !== proposalTemplate || pricing !== initialPricing || notes || items.some(i => i.name || i.rate !== "")) &&
      !window.confirm("¿Reemplazar los textos, los servicios, los ajustes, los costos y las condiciones por la plantilla? Se mantendrán los datos del cliente.")) return;
    setItems(rows.map(asItem));
    setProposal({...template.proposal, contact:proposal.contact, site:proposal.site});
    if (template.proposal.kind === "audit") {
      setPricing({...initialPricing, plan:"Pago único", payments:plans["Pago único"]});
    } else setPricing({...initialPricing,plan:"50 / 50",payments:plans["50 / 50"]});
    setNotes(template.notes);
    setMessage("");
  }
  function addService(id) {
    const service = services.find(s => String(s.id) === id);
    const row = catalog?.find(item => "catalog-" + item.id === id && item.active);
    const next = row ? asItem(row) :
      service && {base:undefined, name:service.name, unit:"hour", qty:1, rate:Number(service.hourly_rate)};
    if (!id || !next) return;
    const empty = items.findIndex(i => !i.name && i.rate === "");
    if (empty >= 0) patch(empty, next);
    else if (items.length < 8) setItems([...items, next]);
    else setMessage("Máximo de ocho servicios por cotización.");
  }
  async function submit(event) {
    event.preventDefault();
    if (busy || !valid) return;
    const action = event.nativeEvent.submitter?.value;
    const send = action === "email";
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setMessage("");
    try {
      const payload = {...fields,tax:config, plan:pricing.plan, costs:pricing.costs, percentages, payments, days: Number(fields.days), ref, currency,
        items: items.map(i => ({name:i.name, unit:i.unit, qty: Number(i.qty), rate: Number(i.rate)}))};
      if (detailed) payload.proposal = proposal;
      if (action === "save") {
        await api.post("/quotes/save",payload);
        setMessage("Versión guardada en el historial.");
      } else if (send) {
        setOutgoing(payload);
      } else {
        const {data,headers} = await api.post("/quotes/pdf", {...payload,archive:action==="pdf"}, {responseType: "blob"});
        const url = URL.createObjectURL(data);
        if (action === "preview") return setPreview(url);
        const link = document.createElement("a");
        link.href = url;
        link.download = ref + ".pdf";
        link.click();
        if (headers["x-quote-saved"] === "false") setMessage("PDF generado, pero no se guardó en el historial.");
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
    } catch (error) {
      let detail = error.response?.data;
      if (detail instanceof Blob) detail = await detail.text().then(JSON.parse).catch(() => null);
      setMessage(detail?.message || "No se pudo completar la operación. Revisa la conexión.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    {historyOpen && <QuoteHistory initialSearch={quoteRef} mail={mail} onPreview={(url,code)=>{setHistoryRef(code);setPreview(url)}}
      onSend={row=>{setHistoryOpen(false);setOutgoing({...row.snapshot,historyId:row.id,historyTotal:row.total})}}
      onCopy={copyQuote} onClose={()=>setHistoryOpen(false)}/> }
    {outgoing && <QuoteEmail quote={outgoing} sender={correo.sender} signature={correo.signature} total={emailTotal(outgoing,breakdown,total)}
      onPreview={url=>{setHistoryRef(outgoing.ref);setPreview(url)}} onClose={(address,saved)=>{
        setOutgoing(null);
        if (address) {
          if (!outgoing.historyId) setRecipient(address);
          setMessage("Correo enviado a " + address + (saved === false ? ". No se guardó en el historial." : ""));
        }
      }}/>}
    <dialog className="quote-preview" ref={viewer} onClose={()=>{setPreview("");setHistoryRef("")}} aria-label="Vista previa del PDF">
      <div className="quote-head">
        <a href={preview} download={(historyRef || ref)+".pdf"}>Descargar PDF</a>
        <a href={preview} target="_blank" rel="noreferrer">Abrir aparte ↗</a>
        <button type="button" onClick={()=>viewer.current.close()}>Cerrar</button>
      </div>
      {preview && <iframe title="Documento comercial" src={preview}/>}
    </dialog>
    <QuoteCatalog uf={uf} dialog={dialog} rows={catalog || []} currency={currency} onSaved={updateCatalog}/>
    <form ref={form} className="quote" onSubmit={submit} onChange={() => setMessage("")}
    onReset={() => { setRecipient(""); setDetailed(false); setProposal(proposalTemplate); setPricing(initialPricing); setNotes(""); setItems([blank()]); setTax(undefined); setCurrency("UF"); setRef(reference()); setMessage(""); }}>
    <div className="quote-head">
      <h1>{detailed ? "Propuesta comercial" : "Cotización"}</h1>
      <div className="flex flex-wrap gap-2">
      <button type="button" disabled={busy} onClick={()=>setHistoryOpen(true)}>Historial</button>
      <button type="button" disabled={!catalog || busy} onClick={() => dialog.current.showModal()}>Gestionar tarifas</button>
      <button type="reset" disabled={busy} onClick={e => {
        if (!window.confirm("¿Limpiar el formulario y generar una nueva referencia?")) e.preventDefault();
      }}>+ Nueva cotización</button></div>
    </div>
    <fieldset disabled={busy}>
      <div className="quote-mode" role="group" aria-label="Formato del documento">
        <button type="button" aria-pressed={!detailed} onClick={()=>setDetailed(false)}>Cotización rápida</button>
        <button type="button" aria-pressed={detailed} onClick={()=>setDetailed(true)}>Propuesta comercial</button>
      </div>
      <div className="quote-uf">
        {uf ? ufLabel(uf) : ufFailed ? <>UF de hoy no disponible. Usa tarifas en su moneda original. <button type="button" onClick={loadUF}>Reintentar</button></> : "Consultando UF…"}
      </div>
      {catalogError && <div className="quote-template">No se pudo cargar el catálogo.<button type="button" onClick={loadCatalog}>Reintentar</button></div>}
      {catalog && <div className="audit-options">
        <h2>Planes de auditoría web</h2>
        {Object.entries(auditPlans).map(([key,plan])=>{
          const row = catalog.find(item=>item.template_key === key && item.active);
          if (!row) return null;
          return <div className="quote-template" key={key}>
            <div><b>{row.name} · {formatMoney(row.rate,"UF")}</b>
              <p>Hasta {plan.pages} páginas · Reunión de {plan.minutes} min · {plan.days} días hábiles</p>
            </div>
            <button type="button" disabled={currency === "CLP" && !uf}
              onClick={()=>applyTemplate(auditPackage(row,plan),[row])}>Usar plan</button>
          </div>;
        })}
      </div>}
      {catalog && templates.map(template => {
        const rows = catalog.filter(row => row.active && row.template_key === template.key);
        return <div key={template.key} className="quote-template">
          <div><b>{template.title}</b><p>{template.scope} · {rows.length} servicios en {currency}</p>
            {rows.some(row => row.rate == null) && <p>Completa los precios aquí o en Gestionar tarifas.</p>}
          </div>
          <button type="button" disabled={!rows.length || (currency === "UF" && !uf && rows.some(r=>r.rate != null))}
            onClick={()=>applyTemplate(template, rows)}>Usar {template.key === "audit" ? "auditoría" : "modernización"}</button>
        </div>;
      })}
      <h2><NavIcon name="user" />Datos del cliente</h2>
      <div className="quote-fields">
        <label>Cliente o empresa<input name="client" required maxLength={60} placeholder="Nombre o razón social" /></label>
        <label>Correo del cliente<input name="email" type="email" value={recipient} onChange={e=>setRecipient(e.target.value)} maxLength={100} placeholder="Para enviar por correo" /></label>
        <label>Teléfono del cliente (opcional)<input type="tel" name="phone" autoComplete="tel" maxLength={30} placeholder="+56 9 1234 5678" /></label>
        <label>Vigencia en días<input name="days" type="number" defaultValue={15} min={1} max={365} required /></label>
        <label>Moneda<select value={currency} onChange={e => {
          const target = e.target.value;
          if (!uf && items.some(i => i.rate !== "")) return setMessage("Se necesita la UF del día para convertir los precios.");
          setItems(items.map(i => {
            const base = i.base ?? {currency, rate:i.rate};
            return {...i, base, rate:priceIn({base}, target, uf)};
          }));
          setTax(undefined); setCurrency(target);
        }}><option>UF</option><option>CLP</option></select></label>
      </div>
      {detailed && <ProposalEditor value={proposal} onChange={setProposal}/>}
      <div className="quote-box">
        <h2><NavIcon name="layers" />Servicios</h2>
        <select aria-label="Añadir del catálogo" value="" onChange={e => addService(e.target.value)}>
          <option value="">Añadir del catálogo ({currency})</option>
          {catalog?.filter(row => row.active && !auditPlans[row.template_key] && (row.currency === currency || uf)).map(row =>
            <option key={row.id} value={`catalog-${row.id}`}>{row.name} · {row.rate == null ? "Pendiente" : formatMoney(priceIn(row,currency,uf),currency)}{row.unit === "hour" && " / h"}</option>)}
          {services.filter(s => s.currency === currency && s.is_active !== false).map(s =>
            <option key={s.id} value={s.id}>{s.name} · {formatMoney(s.hourly_rate, currency)} / h</option>)}
        </select>
        {items.map((item,i) => <div className="quote-row" key={i}>
          <label>Descripción<input required maxLength={52} value={item.name} placeholder="Ej. Desarrollo web" onChange={e => patch(i,{name:e.target.value})} /></label>
          <label>Cobro<select value={item.unit} onChange={e => patch(i,{unit:e.target.value})}>
            <option value="fixed">Fijo</option><option value="hour">Por hora</option>
          </select></label>
          <label>{item.unit === "hour" ? "Horas" : "Cantidad"}<input type="number" required step="0.01" min="0.01" max="9999" value={item.qty} onChange={e => patch(i,{qty:e.target.value})} /></label>
          <label>{item.unit === "hour" ? "Tarifa/h" : "Precio"} ({currency})<input type="number" required min="0" max="999999999" step={1/factor} value={item.rate} onChange={e => patch(i,{rate:e.target.value, base:undefined})} /></label>
          <button type="button" aria-label={`Quitar servicio ${i+1}`} onClick={() => setItems(items.length === 1 ? [blank()] : items.filter((_,j) => j !== i))}>×</button>
        </div>)}
        <button type="button" disabled={items.length >= 8} onClick={() => setItems([...items, blank()])}>+ Agregar servicio</button>
      </div>
      <QuotePricing pricing={pricing} setPricing={setPricing} valid={valid} money={money}
        milestones={result.milestones} revenue={pending ? null : currency === "CLP" ? (breakdown?.net??total) : uf ? Math.round(total*uf.value) : null}/>
      {currency==="CLP" ? <QuoteTax tax={config} summary={pending?null:breakdown} payments={payments} change={setTax}/> :
        <p>Selecciona CLP para desglosar honorarios o IVA.</p>}
      <label className="quote-notes">Condiciones y plazos<textarea value={notes} onChange={e => setNotes(e.target.value)} name="notes" rows={3} maxLength={300} placeholder="Alcance, entrega, impuestos y forma de pago" /></label>
    </fieldset>
    <section className="quote-summary" aria-label="Resumen de cotización">
      <div className="quote-meta">Resumen <span>{ref}</span></div>
      <div className="quote-lines">
        {items.map((item,i) => <div key={i}>
          <span>{item.name || `Servicio ${i+1}`}</span>
          <b>{item.rate === "" || item.qty === "" ? "Pendiente" : formatMoney(subtotal(item)/factor,currency)}</b>
        </div>)}
      </div>
      {percentages.some(Boolean) && <div className="quote-lines">
        <div><span>Precio base</span><b>{money(base)}</b></div>
        {result.adjustments.filter(a=>a.percent).map(a=><div key={a.label}>
          <span>{a.label} ({a.percent}%)</span><b>{money(a.amount)}</b>
        </div>)}
      </div>}
      {breakdown && !pending && config.kind!=="exempt" && <div className="quote-lines">
        {config.mode!=="net" && <div><span>{breakdown.label}</span><b>{money(breakdown.net)}</b></div>}
        <div><span>{breakdown.taxLabel}</span><b>{money(breakdown.charge)}</b></div>
        {config.mode==="net" && <div><span>{breakdown.grossLabel}</span><b>{money(breakdown.gross)}</b></div>}
      </div>}
      <span>{pending ? "Subtotal · faltan datos" : breakdown ? (config.kind==="exempt" || config.mode==="net" ? breakdown.label : breakdown.grossLabel) : "Total"}</span>
      <strong aria-live="polite">{formatMoney(config?.kind==="iva" && breakdown ? breakdown.gross : total,currency)}</strong>
      <button type="submit" value="pdf" disabled={busy || pending || !valid} className="theme-btn-primary">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>
        Descargar PDF
      </button>
      <button type="submit" value="save" disabled={busy || pending || !valid}>Guardar versión</button>
      <button type="submit" value="preview" disabled={busy || pending || !valid}>Vista previa</button>
      <button type="submit" value="email" disabled={!mail || busy || pending || !valid}><NavIcon name="mail" size={17}/>Enviar por correo</button>
      {correo.sender ? <>
        <p>{correo.connected ? "Gmail conectado" : "Remitente"} · {correo.sender}</p>
        {correo.ready ? <button type="button" disabled={busy} onClick={manageMail}>
          {correo.connected ? "Desconectar Gmail" : "Conectar Gmail"}
        </button> : <p>Falta configurar las credenciales de Google Cloud en el backend.</p>}
      </> : !mail && <p>Configura el correo en el backend para habilitar el envío.</p>}
      <p role="status">{busy ? "Procesando…" : message}</p>
    </section>
  </form></>;
}
