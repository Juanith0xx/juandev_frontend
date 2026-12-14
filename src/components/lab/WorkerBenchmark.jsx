import { WORK_SIZES, ms } from '../../services/performanceLab';
export default function WorkerBenchmark({size,onSize,onRun,busy,result}) {
  return <section className="jd-lab-panel jd-perf-panel" aria-labelledby="perf-worker"><div className="jd-lab-panel-head"><h2 id="perf-worker">Main Thread vs Web Worker</h2><span className="jd-lab-meta">THREADING</span></div>
    <p className="jd-perf-description">Ejecuta la misma función de cálculo entero en ambos hilos. Mide el tiempo de cálculo, el tiempo total y la mayor separación entre frames observada.</p>
    <div className="jd-perf-controls"><label>Iteraciones<select value={size} disabled={busy} onChange={e=>onSize(Number(e.target.value))}>{WORK_SIZES.map(n=><option key={n} value={n}>{n.toLocaleString('es-CL')}</option>)}</select></label><button type="button" className="jd-primary" disabled={busy} onClick={onRun}>Comparar hilos →</button></div>
    {result?<><p className="jd-lab-meta">{result.size.toLocaleString('es-CL')} ITERACIONES / CHECKSUM IGUAL: {result.main.checksum}</p><div className="jd-perf-table-wrap"><table className="jd-perf-table"><thead><tr><th>Hilo</th><th>Cálculo</th><th>Total</th><th>Gap máx.</th></tr></thead><tbody>{[['Main',result.main],['Worker',result.worker]].map(([label,r])=><tr key={label}><th>{label}</th><td>{ms(r.computeMs)}</td><td>{ms(r.totalMs)}</td><td>{ms(r.maxFrameGap)}</td></tr>)}</tbody></table></div></>:<p className="jd-perf-empty">Sin mediciones todavía.</p>}
    <p className="jd-lab-muted jd-lab-small">El hilo principal puede bloquear brevemente la interfaz. El Worker tiene costo de arranque y mensajería; no garantiza menor tiempo total. El gap de frames no equivale a FPS exactos.</p>
  </section>;
}
