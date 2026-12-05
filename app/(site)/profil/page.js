'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
export default function Profil() {
  const [b, setB] = useState(null), [nom, setNom] = useState(''), [x, setX] = useState({}), [ob, setOb] = useState([])
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { location.href = '/connexion'; return }
      const p = await supabase.from('profiles').select('prenom,nom').eq('id', user.id).single()
      setNom(p.data ? p.data.prenom + ' ' + p.data.nom : '')
      setB((await supabase.rpc('mes_badges')).data); setX((await supabase.rpc('mes_stats')).data || {}); setOb((await supabase.rpc('mes_objectifs')).data || [])
    })
  }, [])
  if (!b) return <p>Chargement…</p>
  const L = [['merite', 'Badge de mérite (étudiant de la semaine)'], ['or', 'Badge Or'], ['argent', 'Badge Argent'], ['bronze', 'Badge Bronze']]
  return (<><h1>{nom}</h1><p>{b.total} point(s) au total</p>
    <div className="card"><b>Mes statistiques</b><br />Groupes : {x.groupes} · Séances : {x.seances} · Propositions retenues : {x.propositions}<br />Victoires dans mon université : {x.victoires_univ} · Victoires générales : {x.victoires_gen}</div>
    <h2>Mes objectifs de la semaine</h2>
    {ob.map((o, i) => <div className="card" key={i}>{o.label} : {Math.min(o.val, o.cible)}/{o.cible}{o.val >= o.cible ? ' ✓ Objectif accompli' : ''}<div className="bar2"><i style={{ width: Math.min(100, 100 * o.val / o.cible) + '%' }} /></div></div>)}
    {L.map(([k, l]) => <div className="card" key={k}><b>{l}</b> : {b[k]}</div>)}
    <p>Les badges sont comptés sur les semaines terminées, dans votre campus.</p></>)
}
