// Deliberately independent of the authenticated portfolio Axios instance.
const base = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/+$/, '');
export const labBase = `${base}/lab`;
export const operations = [
  { value: 'list', method: 'GET', label: 'Listar tareas', item: false, body: false },
  { value: 'read', method: 'GET', label: 'Obtener tarea', item: true, body: false },
  { value: 'create', method: 'POST', label: 'Crear tarea', item: false, body: true },
  { value: 'update', method: 'PUT', label: 'Actualizar tarea', item: true, body: true },
  { value: 'delete', method: 'DELETE', label: 'Eliminar tarea', item: true, body: false },
];
export const exampleBody = JSON.stringify({ title: 'Implementar API REST', completed: false }, null, 2);
export function endpointFor(operation, id) {
  if (operation.item && !/^[1-9]\d{0,8}$/.test(String(id))) throw new Error('Ingresa un ID entero positivo (máximo 9 dígitos).');
  return operation.item ? `/tasks/${id}` : '/tasks';
}
export async function labRequest({ method, path, token, body, signal }) {
  if (!['GET', 'POST', 'PUT', 'DELETE'].includes(method) || !/^\/(?:sessions|reset|tasks(?:\/[1-9]\d{0,8})?)$/.test(path)) throw new Error('Operación no permitida.');
  const headers = { Accept: 'application/json' };
  if (token) headers['X-Lab-Session'] = token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  if (signal?.aborted) abort();
  const timer = setTimeout(abort, 12_000);
  const start = performance.now();
  try {
    const response = await fetch(`${labBase}${path}`, { method, headers, body, signal: controller.signal, credentials: 'omit', cache: 'no-store', redirect: 'error' });
    const text = await response.text();
    const elapsed = Math.round(performance.now() - start);
    let data = null;
    try { data = JSON.parse(text); } catch { /* empty/non-JSON response */ }
    const allowed = ['content-type', 'cache-control', 'retry-after'];
    return { method, path, status: response.status, statusText: response.statusText, elapsed, bytes: new TextEncoder().encode(text).length,
      data, text, headers: Object.fromEntries(allowed.map(key => [key, response.headers.get(key)]).filter(([, value]) => value !== null)) };
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
}
const quote = value => `'${String(value).replaceAll("'", "'\\''")}'`;
export function codeExamples(operation, path, body) {
  const url = `${labBase}${path}`;
  const command = [`curl -i -X ${operation.method} ${quote(url)}`, '  -H "X-Lab-Session: $LAB_TOKEN"'];
  if (operation.body) command.push("  -H 'Content-Type: application/json'", `  --data-raw ${quote(body)}`);
  const options = { method: operation.method, credentials: 'omit', headers: { 'X-Lab-Session': '__LAB_TOKEN__', ...(operation.body ? { 'Content-Type': 'application/json' } : {}) }, ...(operation.body ? { body } : {}) };
  return { curl: `# Primero: crea una sesión y copia data.token en LAB_TOKEN\ncurl -X POST ${quote(`${labBase}/sessions`)}\n\n${command.join(' \\\n')}`,
    fetch: `const session = await fetch(${JSON.stringify(`${labBase}/sessions`)}, { method: 'POST', credentials: 'omit' });\nconst { data: { token } } = await session.json();\nconst response = await fetch(${JSON.stringify(url)}, ${JSON.stringify(options, null, 2).replace('"__LAB_TOKEN__"', 'token')});\nconsole.log(response.status, await response.text());` };
}
