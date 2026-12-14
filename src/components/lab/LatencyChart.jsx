import { ms } from '../../services/performanceLab';
export default function LatencyChart({samples}) {
  if(!samples.length)return <p className="jd-perf-empty">Ejecuta una prueba para visualizar las muestras HTTP.</p>;
  const max=Math.max(1,...samples.map(s=>s.ms));
  return <><div className="jd-perf-chart" role="img" aria-label="Gráfico de latencia por petición"><svg viewBox="0 0 600 155" aria-hidden="true">
    {[0,1,2,3].map(i=><line key={i} x1="0" x2="600" y1={15+i*40} y2={15+i*40} stroke="currentColor" opacity=".12" strokeDasharray="3 5"/>)}
    {samples.map((s,i)=>{const slot=600/samples.length,h=Math.max(1,s.ms/max*110);return <g key={s.index}><rect x={slot*i+slot*.16} y={135-h} width={slot*.68} height={h} rx="3" className={s.status>=200&&s.status<300?'jd-perf-bar':'jd-perf-bar-error'}/><text x={slot*(i+.5)} y="150" textAnchor="middle" fontSize="10" fill="currentColor">{s.index}</text><title>{`#${s.index} · ${ms(s.ms)} · HTTP ${s.status}`}</title></g>;})}</svg></div>
    <div className="jd-perf-table-wrap"><table className="jd-perf-table"><thead><tr><th>Muestra</th><th>HTTP</th><th>Latencia</th><th>Bytes</th></tr></thead><tbody>{samples.map(s=><tr key={s.index}><td>{s.index}</td><td>{s.status}</td><td>{ms(s.ms)}</td><td>{s.bytes}</td></tr>)}</tbody></table></div></>;
}
