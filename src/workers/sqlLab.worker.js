import { PGlite } from '@electric-sql/pglite';
import { seedSql } from '../services/sqlLabData.js';

let db;
let running = false;
const MAX_ROWS = 200;
const MAX_COLUMNS = 60;
const MAX_CELL = 4000;
const MAX_PAYLOAD = 750000;
function displayValue(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Uint8Array) return `bytea (${value.length} bytes)`;
  if (typeof value === 'object') return JSON.stringify(value, (_, v) => typeof v === 'bigint' ? v.toString() : v);
  return value;
}
async function initialize() {
  db = new PGlite(); // In-memory default: no IndexedDB, server, or credentials.
  await db.waitReady;
  await db.exec(seedSql);
  const version = await db.query('SHOW server_version');
  return version.rows[0].server_version;
}
async function execute(sql) {
  if (typeof sql !== 'string' || !sql.trim() || sql.length > 12000) throw new Error('Escribe una consulta de entre 1 y 12.000 caracteres.');
  const start = performance.now();
  const result = await db.query(sql, [], { rowMode:'array' });
  const elapsed = performance.now() - start;
  const fields = result.fields || [];
  const columns = fields.slice(0, MAX_COLUMNS).map(field => ({name: field.name, type:field.dataTypeID}));
  const source = result.rows || [];
  const rows = [];
  let truncated = source.length > MAX_ROWS || fields.length > MAX_COLUMNS;
  let budget = MAX_PAYLOAD;
  for (const row of source.slice(0, MAX_ROWS)) {
    const converted = row.slice(0, MAX_COLUMNS).map(cell => {
      const value = displayValue(cell);
      if (typeof value === 'string' && value.length > MAX_CELL) { truncated = true; return value.slice(0, MAX_CELL) + '…'; }
      return value;
    });
    budget -= JSON.stringify(converted).length;
    if (budget < 0) { truncated = true; break; }
    rows.push(converted);
  }
  return { columns, rows, total:source.length, affectedRows:result.affectedRows ?? null, elapsed, truncated };
}
self.onmessage = async ({data}) => {
  if (running) return;
  running = true;
  try {
    const result = data.kind === 'init' ? {version:await initialize()} : await execute(data.sql);
    self.postMessage({id:data.id, ok:true, result});
  } catch (error) {
    self.postMessage({id:data.id, ok:false, error:String(error.message || error), code:error.code || ''});
  } finally { running = false; }
};
