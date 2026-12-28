'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import Completer from '../completer'
export default function Profil() {
  const [b, setB] = useState(null), [nom, setNom] = useState(''), [lieu, setLieu] = useState(''), [manque, setManque] = useState(false), [edit, setEdit] = useState(false), [x, setX] = useState({}), [ob, setOb] = useState([]), [ch, setCh] = useState([])
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { location.href = '/connexion'; return }
      const p = await supabase.from('profiles').select('prenom,nom').eq('id', user.id).single(); setNom(p.data ? p.data.prenom + ' ' + p.data.nom : '')
      supabase.from('profiles').select('institution_id').eq('id', user.id).single().then(r => setManque(!r.data?.institution_id))
      supabase.from('profiles').select('institutions(nom,campuses(nom,universities(nom)))').eq('id', user.id).single().then(r => { const i = r.data?.institutions; if (i) setLieu([i.campuses?.universities?.nom, i.nom].filter(Boolean).join(' · ')) })
      setX((await supabase.rpc('mes_stats')).data || {}); setOb((await supabase.rpc('mes_objectifs')).data || []); setCh((await supabase.rpc('mes_points_semaines')).data || [])
      setB((await supabase.rpc('mes_badges')).data)
    })
  }, [])
  if (!b) return <p>Chargement…</p>
  const max = Math.max(1, ...ch.map(c => c.pts)), T = [['⭐ Points', b.total], ['👥 Groupes', x.groupes], ['🏫 Victoires université', x.victoires_univ], ['🏆 Victoires générales', x.victoires_gen]]
  const B = [['Mérite', b.merite, '#0a7a4b'], ['Or', b.or, '#e0a800'], ['Argent', b.argent, '#7d8794'], ['Bronze', b.bronze, '#b5651d']]
  const oq = ob.filter(o => !o.label.includes('propositions'))
  const tot = oq.reduce((s, o) => s + o.cible, 0), fait = oq.reduce((s, o) => s + Math.min(o.val, o.cible), 0), pct = tot ? Math.round(100 * fait / tot) : 0
  return (<div className="dash"><aside className="side"><a href="/groupes">Mes groupes</a><a href="/rejoindre">Rejoindre</a><a href="/defis">Défis</a><a href="/classement">Classements</a><a href="/tableau-honneur">Tableau d’honneur</a>
      <button onClick={async () => { await supabase.auth.signOut(); location.href = '/' }}>Se déconnecter</button></aside>
    <section><div className="banner"><h1>Bonjour {nom.split(' ')[0]}</h1>{lieu && <p>{lieu}</p>}</div>
      {(manque || edit) && <Completer edit={!manque} onClose={edit ? () => setEdit(false) : undefined} />}
      {!manque && !edit && <p><button className="alt" onClick={() => setEdit(true)}>Modifier mon profil</button></p>}
      <div className="tiles">{T.map(([l, v]) => <div className="tile" key={l}><b>{v ?? 0}</b><span>{l}</span></div>)}</div>
      <div className="two"><div className="card"><b>Mes points par semaine</b>
        <svg className="chart" viewBox="0 0 320 130">{ch.map((c, i) => { const h = 80 * c.pts / max; return (<g key={i}><rect x={12 + i * 38} y={100 - h} width="26" height={Math.max(h, 2)} rx="4" fill="#0a7a4b" /><text x={25 + i * 38} y="94" fontSize="11" textAnchor="middle" fill="currentColor" dy={-h}>{c.pts}</text><text x={25 + i * 38} y="118" fontSize="9" textAnchor="middle" fill="currentColor">{c.sem}</text></g>) })}</svg></div>
      <div className="card" style={{ textAlign: 'center' }}><b>Objectifs de la semaine</b>
        <svg viewBox="0 0 120 120" width="130"><circle cx="60" cy="60" r="48" fill="none" stroke="var(--soft)" strokeWidth="12" /><circle cx="60" cy="60" r="48" fill="none" stroke="#0a7a4b" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${3.016 * pct} 302`} transform="rotate(-90 60 60)" /><text x="60" y="67" textAnchor="middle" fontSize="22" fontWeight="700" fill="currentColor">{pct}%</text></svg></div></div>
      <h2>Mes badges (par campus)</h2><div className="tiles">{B.map(([l, v, c]) => <div className="tile" key={l} style={{ borderTop: '5px solid ' + c }}><b>{v}</b><span>{l}</span></div>)}</div>
      {ob.filter(o => !o.label.includes('propositions')).map((o, i) => <div className="card" key={i}>{o.label} : {Math.min(o.val, o.cible)}/{o.cible}{o.val >= o.cible ? ' ✓' : ''}<div className="bar2"><i style={{ width: Math.min(100, 100 * o.val / o.cible) + '%' }} /></div></div>)}</section></div>)
}
