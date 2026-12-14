export default function RequestHistory({ history, onSelect, onClear }) {
  return <section className="jd-lab-panel"><div className="jd-lab-panel-head"><h2>Historial</h2><button className="jd-secondary jd-lab-mini" type="button" disabled={!history.length} onClick={onClear}>Limpiar</button></div>
    {history.length ? <ol className="jd-lab-history">{history.map((item, index) => <li key={item.key}><button type="button" onClick={() => onSelect(item)}><span className="jd-lab-meta">{item.method}</span><code>{item.path}</code><strong className={item.status < 400 ? 'jd-lab-good' : 'jd-lab-bad'}>{item.status}</strong><small>{item.elapsed} ms</small><span className="jd-lab-muted">#{history.length - index}</span></button></li>)}</ol> : <p className="jd-lab-muted jd-lab-small">Las últimas 15 respuestas de esta visita aparecerán aquí.</p>}
  </section>;
}
