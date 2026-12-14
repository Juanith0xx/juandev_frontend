import algorithmSource from '../../services/algorithmLab.js?raw';

export default function AlgorithmCode({ algorithm, onCopy }) {
  const source = algorithmSource.match(new RegExp(`^function ${algorithm.id}\\([^\n]*\n[\\s\\S]*?^}`, 'm'))?.[0] || algorithm.run.toString();
  return <section className="jd-lab-panel"><div className="jd-lab-panel-head"><h2>JavaScript / implementación</h2><button type="button" className="jd-secondary jd-lab-mini" onClick={() => onCopy(source)}>Copiar código</button></div>
    <pre className="jd-lab-output jd-algo-source" tabIndex={0}><code>{source}</code></pre>
    <p className="jd-lab-small jd-lab-muted">Código real del algoritmo instrumentado. Las funciones c.compare, c.compareValue, c.compareAux, c.swap y c.write registran operaciones y actualizan la visualización; este fragmento requiere ese contexto auxiliar para ejecutarse.</p>
    <dl className="jd-algo-complexity">{[['Mejor caso',algorithm.best],['Promedio',algorithm.average],['Peor caso',algorithm.worst],['Espacio auxiliar',algorithm.space]].map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <p className="jd-lab-small jd-lab-muted">Complejidad teórica del algoritmo sin contar el almacenamiento de fotogramas ni la preparación de datos para búsqueda binaria.</p>
  </section>;
}
