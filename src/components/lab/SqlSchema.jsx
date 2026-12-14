import { schema } from '../../services/sqlLabData';

export default function SqlSchema({ onSelect }) {
  return <section className="jd-lab-panel jd-sql-schema"><div className="jd-lab-panel-head"><h2>Database explorer</h2><span className="jd-lab-meta">05 TABLAS</span></div>
    <p className="jd-lab-small jd-lab-muted">Esquema inicial de demostración. PK = primaria · FK = foránea.</p>
    <div className="jd-sql-tables">{schema.map((table, index) => <details key={table.name} open={index === 1 ? true : undefined}><summary><span aria-hidden="true">▤</span> {table.name}</summary><ul>{table.columns.map(([name,type,key]) => <li key={name}><code>{name}</code><small>{type}{key ? ` · ${key}` : ''}</small></li>)}</ul><button className="jd-secondary jd-lab-mini" type="button" onClick={() => onSelect(`SELECT *\nFROM ${table.name}\nORDER BY ${table.columns[0][0]};`)}>Consultar tabla →</button></details>)}</div>
    <details className="jd-sql-relations"><summary>Ver relaciones (ERD)</summary><div className="jd-sql-erd" aria-label="Relaciones del esquema inicial"><div><code>clients</code><span>1 → N</span><code>projects</code></div><div><code>projects</code><span>1 → N</span><code>tasks</code></div><div><code>projects</code><span>1 → N</span><code>project_technologies</code></div><div><code>technologies</code><span>1 → N</span><code>project_technologies</code></div></div><p className="jd-lab-small jd-lab-muted">La tabla puente conecta proyectos y tecnologías (N:M).</p></details>
  </section>;
}
