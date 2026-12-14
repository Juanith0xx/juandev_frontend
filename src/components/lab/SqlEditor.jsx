import { useRef } from 'react';

const keywords = /^(SELECT|FROM|WHERE|JOIN|INNER|LEFT|RIGHT|FULL|OUTER|ON|AS|GROUP|BY|ORDER|ASC|DESC|HAVING|LIMIT|OFFSET|WITH|RECURSIVE|DISTINCT|AND|OR|NOT|NULL|TRUE|FALSE|IS|IN|EXISTS|CASE|WHEN|THEN|ELSE|END|UNION|ALL|EXPLAIN|ANALYZE|BUFFERS|FILTER|OVER|PARTITION|INSERT|INTO|VALUES|UPDATE|SET|DELETE|RETURNING|CREATE|TABLE|DROP|ALTER|COUNT|SUM|AVG|MIN|MAX|ROUND|BETWEEN)$/i;
function tokenize(sql) {
  const parts = sql.split(/(--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z_0-9]*\b)/g);
  return parts.map((part, index) => {
    const kind = part.startsWith('--') || part.startsWith('/*') ? 'comment' : part.startsWith("'") ? 'string' : keywords.test(part) ? 'keyword' : /^\d+(?:\.\d+)?$/.test(part) ? 'number' : '';
    return <span key={index} className={kind ? `sql-${kind}` : undefined}>{part}</span>;
  });
}
export default function SqlEditor({ value, onChange, onRun, busy }) {
  const highlight = useRef(null);
  return <div className="jd-sql-editor">
    <pre ref={highlight} aria-hidden="true">{tokenize(value)}{'\n'}</pre>
    <textarea aria-label="Consulta SQL" spellCheck={false} autoCapitalize="off" autoCorrect="off" wrap="off" maxLength={12000} value={value} onChange={event => onChange(event.target.value)} onScroll={event => { if (highlight.current) { highlight.current.scrollTop = event.currentTarget.scrollTop; highlight.current.scrollLeft = event.currentTarget.scrollLeft; } }} onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); if (!busy) onRun(); } }}/>
  </div>;
}
