export default function PerformanceMetrics({items}) {
  return <div className="jd-perf-metrics">{items.map(({label,value,detail})=><div className="jd-perf-metric" key={label}><span>{label}</span><strong>{value}</strong>{detail&&<small>{detail}</small>}</div>)}</div>;
}
