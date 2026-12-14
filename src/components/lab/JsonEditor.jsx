export default function JsonEditor({ value, onChange }) {
  return <div className="jd-lab-json-editor"><label htmlFor="lab-json">Request body · JSON</label><textarea id="lab-json" value={value} onChange={event => onChange(event.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" rows={7} maxLength={8192}/><small className="jd-lab-muted">title: texto de 1–120 caracteres · completed: booleano</small></div>;
}
