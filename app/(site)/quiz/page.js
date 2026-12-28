'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { fr } from '../../../lib/erreurs'
const D = ['', '🥉 Bronze', '🥈 Argent', '🥇 Or']
export default function Quiz() {
  const [e, setE] = useState(null), [q, setQ] = useState(null), [t, setT] = useState(0), [m, setM] = useState('')
  const rpc = async (f, a) => { const { data, error } = await supabase.rpc(f, a); if (error) setM(fr(error.message)); return error ? undefined : data }
  const etat = () => rpc('ligue_etat').then(d => d && setE(d))
  const next = async () => { const d = await rpc('quiz_suivante'); if (d === undefined) return; setQ(d); if (d) setT(d.reste); else { setM(x => x + ' Quiz terminé.'); etat() } }
  const rep = async i => { const id = q.id; setQ(null); const g = await rpc('quiz_repondre', { p_id: id, p_choix: i }); if (g !== undefined) { setM(g ? '+' + g + ' points !' : 'Pas de point.'); next() } }
  useEffect(() => { etat() }, [])
  // Le chrono ne tourne que lorsque la page est affichée
  useEffect(() => { if (!q) return; const x = setTimeout(() => { if (document.hidden) return; if (t > 0) { supabase.rpc('quiz_tic', { p_id: q.id }).then(() => {}); setT(t - 1) } else rep(-1) }, 1000); return () => clearTimeout(x) }, [q, t])
  useEffect(() => { if (!q) return; const retour = () => { if (!document.hidden) next() }; document.addEventListener('visibilitychange', retour); return () => document.removeEventListener('visibilitychange', retour) }, [q])
  if (!e) return <p>{m || 'Chargement…'}</p>
  const i = e.classement.findIndex(x => x.id === e.moi), c = e.classement
  return (<><h2>Ligue de la semaine</h2><p>Ta division : <b>{D[e.division]}</b></p><p>{m}</p>
    {q ? <div className="card"><p>⏱ {t} s</p><b>{q.texte}</b>{q.choix.map((x, k) => <button className="alt" style={{ width: '100%' }} key={k} onClick={() => rep(k)}>{x}</button>)}</div>
      : e.titre ? <button onClick={() => { setM(''); next() }}>Jouer : {e.titre}</button> : <p>Pas encore de quiz cette semaine.</p>}
    <div className="card"><b>Classement de ta division</b>
      {i > 0 && <p>Tu es {i + 1}e, il te manque {c[i - 1].pts - c[i].pts + 1} points pour passer {i === 1 ? '1er' : i + 'e'}.</p>}
      {c.slice(0, 10).map((x, k) => <p key={x.id}>{k + 1}. {x.nom} — {x.pts}</p>)}</div>
    <div className="card"><b>Bataille des universités (moyenne)</b>{e.universites.map(u => <p key={u.nom}>{u.nom} : {u.moy} ({u.n} joueur{u.n > 1 && 's'})</p>)}</div>
    {e.podium.length > 0 && <div className="card"><b>Podium de la semaine passée</b>{e.podium.map((x, k) => <p key={k}>{['🥇', '🥈', '🥉'][k]} {x.nom} — {x.pts}</p>)}
      <a href={'https://wa.me/?text=' + encodeURIComponent('Podium Étudiants du Bénin : ' + e.podium.map((x, k) => (k + 1) + '. ' + x.nom).join(', '))}>Partager sur WhatsApp</a></div>}</>)
}
