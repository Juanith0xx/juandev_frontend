import {rates} from "../../utils/quoteTax";
import {formatMoney} from "../../utils/formatMoney";

export default function QuoteTax({tax,change,summary,payments}) {
  return <div className="quote-pricing">
    <details open>
      <summary>Documento tributario</summary>
      <div className="quote-fields">
        <label>Tipo de documento<select value={tax?.kind || ""} onChange={e=>{
          const kind=e.target.value;
          const current=Number(new Intl.DateTimeFormat("es-CL",{year:"numeric",timeZone:"America/Santiago"}).format(new Date()));
          change(kind==="fees"?{kind,mode:"net",years:[current,current,current]}:kind?{kind}:undefined);
        }}>
          <option value="">Sin desglose tributario</option>
          <option value="fees">Boleta de honorarios</option>
          <option value="iva">Factura afecta a IVA (19 %)</option>
          <option value="exempt">Factura exenta</option>
        </select></label>
        {tax?.kind==="fees" && <>
          <label>Valores ingresados<select value={tax.mode} onChange={e=>change({...tax,mode:e.target.value})}>
            <option value="net">Líquidos a recibir</option>
            <option value="gross">Brutos antes de retención</option>
          </select></label>
          {(payments.length?payments:[{name:"Pago único"}]).map((m,i)=>
            <label key={i}>Año de pago · {m.name}
              <select value={tax.years[i]} onChange={e=>{
                const years=[...tax.years]; years[i]=Number(e.target.value);change({...tax,years});
              }}>
                {Object.entries(rates).map(([year,rate])=><option key={year} value={year}>{year} · {(rate/100).toLocaleString("es-CL")} %</option>)}
              </select>
            </label>)}
        </>}
      </div>
      {tax?.kind==="iva" && <p>Ingresa precios netos. El IVA se añade al total de cada pago.</p>}
      {tax?.kind==="exempt" && <p>Selecciona esta opción solo si corresponde emitir una factura exenta.</p>}
      {tax?.kind==="fees" && <p>Revisa el año previsto de cada pago. La retención es referencial y se ajusta a la tasa vigente al pagar.</p>}
      {summary && tax.kind!=="exempt" && <div className="quote-lines">
        {summary.parts.map((p,i)=><div key={i}>
          <span>{p.name} · {summary.fees?p.year:"IVA"}<br/>{summary.fees?"Líquido":"Neto"} {formatMoney(p.net)}</span>
          <b>{summary.fees?"Bruto":"Total"} {formatMoney(p.gross)}<br/>{summary.fees?"Retención":"IVA"} {formatMoney(p.charge)}</b>
        </div>)}
      </div>}
    </details>
  </div>;
}
