export function Sel({ label, value, onChange, items, disabled }) {
  return (<><label>{label}</label>
    <select value={value} onChange={e => onChange(e.target.value)} disabled={disabled} required>
      <option value="">Choisir…</option>
      {items.map(i => <option key={i.id} value={i.id}>{i.nom || i.label}</option>)}
    </select></>)
}
