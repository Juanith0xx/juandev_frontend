export function responseText(result) { return !result ? '' : result.status === 204 ? '' : result.data !== null ? JSON.stringify(result.data, null, 2) : result.text; }
export default function ResponseViewer({ result, onCopy, busy }) {
  const output = responseText(result);
  return <section className="jd-lab-panel" aria-busy={busy}><div className="jd-lab-panel-head"><h2>Response</h2><button className="jd-secondary jd-lab-mini" type="button" disabled={!output} onClick={() => onCopy(output)}>Copiar JSON</button></div>
    <div className="jd-lab-response-metrics" role="status">{result ? <><strong className={result.status < 400 ? 'jd-lab-good' : 'jd-lab-bad'}>HTTP {result.status} {result.statusText}</strong><span>{result.elapsed} ms</span><span>{result.bytes} B</span></> : <span>{busy ? 'Consultando API…' : 'Sin peticiones ejecutadas'}</span>}</div>
    <pre className="jd-lab-output" tabIndex={0}>{result ? output || 'Sin cuerpo de respuesta.' : 'Selecciona una operación y ejecuta tu primera petición.'}</pre>
    {result && <details className="jd-lab-headers"><summary>Headers permitidos</summary><dl>{Object.entries(result.headers).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl></details>}
    <p className="jd-lab-muted jd-lab-small">Tiempo medido en el navegador, incluyendo red y lectura del cuerpo. Tamaño UTF-8 del cuerpo recibido, no tráfico comprimido.</p>
  </section>;
}
