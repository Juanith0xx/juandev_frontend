import { DATA_SIZES, LOOKUPS, ms } from '../../services/performanceLab';
export default function BenchmarkPanel({size,onSize,onRun,busy,result}) {
  return <section className="jd-lab-panel jd-perf-panel" aria-labelledby="perf-js"><div className="jd-lab-panel-head"><h2 id="perf-js">JavaScript Benchmark</h2><span className="jd-lab-meta">RUNTIME / LOOKUPS</span></div>
    <p className="jd-perf-description">Compara búsquedas de pertenencia en Array, Set, Map y Object. Mismas claves, 50% de aciertos, cinco rondas por estructura y una ronda de calentamiento.</p>
    <div className="jd-perf-controls"><label>Elementos<select value={size} onChange={e=>onSize(Number(e.target.value))} disabled={busy}>{DATA_SIZES.map(n=><option key={n} value={n}>{n.toLocaleString('es-CL')}</option>)}</select></label><button className="jd-primary" type="button" disabled={busy} onClick={onRun}>Ejecutar benchmark →</button></div>
    {result?<><p className="jd-lab-meta">{result.size.toLocaleString('es-CL')} ELEMENTOS / {LOOKUPS} CONSULTAS POR RONDA</p><div className="jd-perf-table-wrap"><table className="jd-perf-table"><thead><tr><th>Estructura</th><th>Preparación</th><th>Mediana búsqueda</th><th>Aciertos</th></tr></thead><tbody>{result.rows.map(r=><tr key={r.name}><th>{r.name}</th><td>{ms(r.setupMs)}</td><td>{ms(r.medianMs)}</td><td>{r.hits}/{r.lookups}</td></tr>)}</tbody></table></div></>:<p className="jd-perf-empty">Sin mediciones todavía.</p>}
    <p className="jd-lab-muted jd-lab-small">Se ejecuta en un Worker. La preparación incluye la construcción de la estructura; la mediana excluye esa preparación. El resultado depende del motor, JIT, hardware y carga del equipo.</p>
  </section>;
}
