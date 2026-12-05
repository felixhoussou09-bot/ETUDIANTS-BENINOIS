export function Sel({ label, value, onChange, items, disabled }) {
  return (<><label>{label}</label>
    <select value={value} onChange={e => onChange(e.target.value)} disabled={disabled} required>
      <option value="">Choisir…</option>
      {items.map(i => <option key={i.id} value={i.id}>{i.nom || i.label}</option>)}
    </select></>)
}
const SZ = [52, 40, 34, 28, 26, 24, 22, 20, 19, 18]
export function Podium({ rows }) {
  return rows.slice(0, 10).map((r, i) => (<div key={i} className={'pod p' + (i + 1)} style={{ fontSize: `clamp(15px,${SZ[i] / 6}vw,${SZ[i]}px)` }}>
    {i === 0 && <span className="cr">👑</span>}<span className="rk">{r.rang ?? i + 1}</span><div><div className="pn">{r.nom}</div><div className="pu">{r.universite || r.uni}{r.pts != null ? ` · ${r.pts} pts` : ''}</div></div></div>))
}
