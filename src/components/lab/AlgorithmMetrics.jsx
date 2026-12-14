export default function AlgorithmMetrics({ frame, algorithm }) {
  return <div className="jd-algo-metrics">
    {[['Comparaciones', frame.comparisons], ['Intercambios', frame.swaps], ['Escrituras', frame.writes], ['Peor caso', algorithm.worst]].map(([label, value]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}
  </div>;
}
