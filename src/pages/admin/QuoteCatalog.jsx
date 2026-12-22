import { auditPlans } from "../../services/auditPlans";
import { equivalent, priceIn, ufLabel } from "../../utils/quoteCurrency";
import { useRef, useState } from "react";
import api from "../../api/axios";
import { formatMoney } from "../../utils/formatMoney";

export default function QuoteCatalog({ dialog, rows, onSaved, currency, uf }) {
  const [draft, setDraft] = useState(null);
  const isPlan = Boolean(auditPlans[draft?.template_key]);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const search = useRef(null);
  const visible = rows.filter(row => row.name.toLowerCase().includes(filter.trim().toLowerCase()));

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const {id, name, rate, currency, unit, active} = draft;
    const payload = {name, rate:Number(rate), currency, unit, active};
    try {
      const {data} = id ? await api.put("/quote-catalog/" + id, payload)
        : await api.post("/quote-catalog", payload);
      onSaved(data);
      setDraft(null);
      setFilter("");
      search.current?.focus();
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo guardar la tarifa.");
    } finally {
      setSaving(false);
    }
  }

  return <dialog ref={dialog} className="quote-catalog" aria-labelledby="catalog-title"
    onCancel={e => { if (saving) e.preventDefault(); }}
    onClose={() => { setDraft(null); setError(""); setFilter(""); }}>
    <div className="quote">
      <div className="quote-head">
        <h2 id="catalog-title">{draft ? (draft.id ? "Editar tarifa" : "Nuevo servicio") : "Catálogo de tarifas"}</h2>
        <button type="button" disabled={saving} onClick={() => dialog.current.close()}>Cerrar</button>
      </div>
      <p>{uf ? ufLabel(uf) : "Conversión a UF no disponible"}</p>
      {draft ? <form onSubmit={save}>
        <fieldset disabled={saving}>
          <label>Nombre del servicio<input autoFocus required maxLength={52} value={draft.name}
            onChange={e => setDraft({...draft,name:e.target.value})}/></label>
          <div className="quote-fields">
            <label>Moneda<select disabled={isPlan || !!draft.template_order || (!uf && draft.rate !== "")} value={draft.currency}
              onChange={e => setDraft({...draft,currency:e.target.value,rate:priceIn(draft,e.target.value,uf)})}>
              <option>UF</option><option>CLP</option>
            </select></label>
            <label>Cobro<select disabled={isPlan} value={draft.unit} onChange={e => setDraft({...draft,unit:e.target.value})}>
              <option value="fixed">Fijo</option><option value="hour">Por hora</option>
            </select></label>
          </div>
          <label>Tarifa en {draft.currency}{draft.currency === "CLP" ?
            <input type="text" inputMode="numeric" required maxLength={11} pattern="[0-9]+"
              value={draft.rate === "" ? "" : String(Number(draft.rate))}
              onChange={e => {
                const value = e.target.value;
                if (/^([0-9]*|[0-9]{1,3}(\.[0-9]{3})+)$/.test(value)) setDraft({...draft,rate:value.replaceAll(".", "")});
              }}/> :
            <input type="number" required min={isPlan ? "0.01" : "0"} max="999999999" step="0.01" value={draft.rate}
              onChange={e => setDraft({...draft,rate:e.target.value})}/>}</label>
          {draft.rate !== "" && <b className="theme-accent">{formatMoney(draft.rate,draft.currency)}{equivalent(draft,uf)}</b>}
          <label>Estado<select value={String(draft.active)} onChange={e => setDraft({...draft,active:e.target.value === "true"})}>
            <option value="true">Activo</option><option value="false">Inactivo</option>
          </select></label>
          {isPlan && <p>El nombre, precio y estado de este plan se publican en el portafolio al guardar.</p>}
          {draft.template_order && <p>Este servicio pertenece a una plantilla. Si lo desactivas, se omitirá al volver a cargar la plantilla.</p>}
          <div className="quote-head">
            <button type="button" onClick={() => {setDraft(null); setError("");}}>Cancelar</button>
            <button className="theme-btn-primary" type="submit">{saving ? "Guardando…" : "Guardar tarifa"}</button>
          </div>
          {error && <p role="alert">{error}</p>}
        </fieldset>
      </form> : <>
        <p>Los planes de auditoría activos son públicos. Las demás tarifas son privadas. Las asesorías públicas se editan en Asesorías. Los cambios conservan los precios de la cotización en curso.</p>
        <button className="theme-btn-primary" onClick={() => setDraft({name:"",currency,unit:"fixed",rate:"",active:true})}>+ Nuevo servicio</button>
        <input ref={search} type="search" placeholder="Buscar servicio" aria-label="Buscar servicio" value={filter} onChange={e => setFilter(e.target.value)}/>
        <ul>{visible.map(row => <li key={row.id}>
          <div><b>{row.name}</b><p>{row.rate == null ? "Precio pendiente" : formatMoney(row.rate,row.currency)}{equivalent(row,uf)} · {row.unit === "hour" ? "Por hora" : "Fijo"}{auditPlans[row.template_key] ? " · Plan público" : row.template_key === "audit" ? " · Auditoría web" : row.template_order ? " · Modernización web" : ""}{!row.active && " · Inactivo"}</p></div>
          <button aria-label={"Editar " + row.name} onClick={() => setDraft({...row,rate:row.rate ?? ""})}>Editar</button>
        </li>)}</ul>
        {!visible.length && <p>Sin resultados.</p>}
      </>}
    </div>
  </dialog>;
}
