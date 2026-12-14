export function cellText(value) {
  return value == null ? 'NULL' : String(value);
}
// Neutralize spreadsheet formula prefixes when exporting user-entered text.
export function csvCell(value) {
  if (value == null) return '';
  let text = String(value);
  if (typeof value === 'string' && /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export function toCsv(result) {
  return [result.columns.map(c => csvCell(c.name)).join(','), ...result.rows.map(row => row.map(csvCell).join(','))].join('\r\n');
}
export function downloadText(text, filename, mime) {
  const url = URL.createObjectURL(new Blob([text], {type:mime}));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
