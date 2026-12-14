export default function AlgorithmChart({ frame, kind }) {
  return <div className="jd-algo-visual">
    <div className="jd-algo-chart-scroll" tabIndex={0} aria-label="Gráfico de valores; desplazable horizontalmente">
      <div className="jd-algo-chart" style={{ minWidth: Math.max(280, frame.values.length * 29) }}>
        {frame.values.map((value, index) => {
          const active = frame.active.includes(index);
          const complete = frame.done && (kind === 'sort' || frame.found === index);
          const outside = frame.range && (index < frame.range[0] || index > frame.range[1]);
          return <div key={index} className={`jd-algo-column${active ? ' is-active' : ''}${complete ? ' is-complete' : ''}${outside ? ' is-outside' : ''}`}>
            <div className="jd-algo-bar-area"><div className="jd-algo-bar" style={{ height: `${value}%` }}><span>{value}</span></div></div><small>{index}</small>
          </div>;
        })}
      </div>
    </div>
    <div className="jd-algo-legend"><span><i/> Datos</span><span><i className="active"/> Comparación / escritura</span><span><i className="complete"/> Resultado</span></div>
    <p className="jd-algo-step-text" aria-live="polite">{frame.message}</p>
  </div>;
}
