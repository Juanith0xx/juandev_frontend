import { labels } from "../../utils/quoteMath";
import { formatMoney } from "../../utils/formatMoney";

export const plans = {
  "Sin desglose": [],
  "50 / 50": [{name:"Inicio",percent:50},{name:"Publicación",percent:50}],
  "30 / 40 / 30": [{name:"Inicio",percent:30},{name:"Entrega parcial",percent:40},{name:"Publicación",percent:30}],
  "Pago único": [{name:"Entrega",percent:100}],
};

export const initialPricing = {rates:[0,0,0,0], payments:[], plan:"Sin desglose", costs:["","","",""]};

export default function QuotePricing({pricing, setPricing, revenue, milestones, money, valid}) {
  const {rates, payments, plan, costs} = pricing;
  function change(key, index, value) {
    setPricing({...pricing, [key]:pricing[key].map((v,i) => i === index ? value : v)});
  }
  const cost = Math.round(costs[0]*costs[1] + Number(costs[2]) + Number(costs[3]));
  const profit = revenue - cost;
  return <div className="quote-pricing">
    <details open>
      <summary>Ajustes comerciales</summary>
      <p>Los recargos se calculan sobre el precio base. El descuento se aplica al final. Los ajustes aparecen en el PDF.</p>
      <div className="quote-fields">
        {labels.map((label,i) => <label key={label}>{label} (%)
          <input type="number" min="0" max="100" step="0.01" placeholder="0" value={rates[i]}
            onChange={e=>change("rates",i,e.target.value)}/>
        </label>)}
      </div>
    </details>
    <details open>
      <summary>Pagos por hitos</summary>
      <label>Distribución<select value={plan} onChange={e=>setPricing({...pricing,plan:e.target.value,payments:plans[e.target.value]})}>
        {Object.keys(plans).map(key=><option key={key}>{key}</option>)}
      </select></label>
      {payments.map((m,i)=><div className="quote-payment" key={i}>
        <label>Hito {i+1}<input required maxLength={32} value={m.name} onChange={e=>change("payments",i,{...m,name:e.target.value})}/></label>
        <label>Pago (%)<input required type="number" min="0.01" max="100" step="0.01" value={m.percent}
          onChange={e=>change("payments",i,{...m,percent:e.target.value})}/></label>
        {valid && <b>{money(milestones[i].amount)}</b>}
      </div>)}
      {!valid && <p role="alert">Los porcentajes de pago deben sumar 100 %.</p>}
    </details>
    <details>
      <summary>Rentabilidad · Solo para ti</summary>
      <p>Estimación antes de impuestos. Los costos se ingresan en pesos y quedan fuera del PDF y del correo.</p>
      <div className="quote-fields">
        {["Horas estimadas","Costo por hora (CLP)","Infraestructura (CLP)","Licencias y otros (CLP)"].map((label,i)=>
          <label key={label}>{label}<input type="number" min="0" step={i ? 1 : 0.01} value={costs[i]} placeholder="0"
            onChange={e=>change("costs",i,e.target.value)}/></label>)}
      </div>
      {revenue == null || costs[0] === "" || costs[1] === "" ?
        <p>Completa precios, horas y costo por hora. En UF se necesita la referencia diaria.</p> :
        <div className="quote-template">
          <span>Costo {formatMoney(cost)}</span>
          <b style={{color:profit < 0 ? "var(--theme-danger)" : "var(--theme-accent)"}}>
            {profit < 0 ? "Pérdida" : "Utilidad"} {formatMoney(Math.abs(profit))}
          </b>
          <span>Margen {revenue ? (profit/revenue).toLocaleString("es-CL",{style:"percent",maximumFractionDigits:1}) : "—"}</span>
        </div>}
    </details>
  </div>;
}
