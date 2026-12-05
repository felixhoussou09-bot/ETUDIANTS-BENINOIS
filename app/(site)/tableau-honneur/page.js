'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
export default function Honneur() {
  const [d, setD] = useState(null)
  useEffect(() => { supabase.rpc('tableau_honneur').then(r => setD(r.data)) }, [])
  if (!d) return <p>Chargement…</p>
  const date = s => new Date(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
  return (<><h1>Tableau d'honneur</h1>
    <h2>Les meilleurs de tous les temps</h2>
    {d.top.length === 0 && <p>Les premiers noms apparaîtront dès que des points seront gagnés.</p>}
    {d.top.map((x, i) => <p key={i}><b>{x.rg}.</b> {x.nom} – {x.uni} – {x.pts} pts</p>)}
    {d.multi.length > 0 && (<><h2>Plusieurs semaines gagnées</h2>
      {d.multi.map((x, i) => <p key={i}>{x.nom} : {x.n} victoires générales</p>)}</>)}
    <h2>Anciens étudiants de la semaine</h2>
    {d.semaines.length === 0 && <p>Aucune semaine terminée pour le moment.</p>}
    {d.semaines.map((x, i) => <p key={i}>Semaine du {date(x.sem)} – {x.gen ? '★ ' : ''}{x.uni} : {x.nom} ({x.pts} pts)</p>)}</>)
}
