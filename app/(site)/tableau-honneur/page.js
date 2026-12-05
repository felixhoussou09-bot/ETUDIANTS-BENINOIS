'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { Podium } from '../../../lib/ui'
const SC = [['general', 'Général'], ['universite', 'Mon université'], ['campus', 'Mon campus'], ['etablissement', 'Mon établissement']]
export default function Honneur() {
  const [d, setD] = useState(null), [sc, setSc] = useState('general'), [rows, setR] = useState(null)
  useEffect(() => { supabase.rpc('tableau_honneur').then(r => setD(r.data)) }, [])
  useEffect(() => { setR(null); supabase.rpc('classement', { p_scope: sc, p_hebdo: false }).then(r => setR(r.data || [])) }, [sc])
  if (!d) return <p>Chargement…</p>
  const date = s => new Date(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
  const top = sc === 'general' && rows && rows.length === 0 ? d.top.map(x => ({ rang: x.rg, nom: x.nom, uni: x.uni, pts: x.pts })) : rows
  return (<><h1>🏆 Tableau d'honneur</h1>
    <div className="tabs">{SC.map(([k, l]) => <button key={k} className={sc === k ? 'on alt' : 'alt'} onClick={() => setSc(k)}>{l}</button>)}</div>
    {top && top.length === 0 && <p>Les premiers noms apparaîtront dès que des points seront gagnés.</p>}
    {top && <Podium rows={top} />}
    {sc === 'general' && d.multi.length > 0 && (<><h2>Plusieurs semaines gagnées</h2>{d.multi.map((x, i) => <p key={i}>{x.nom} : {x.n} victoires générales</p>)}</>)}
    {sc === 'general' && (<><h2>Anciens étudiants de la semaine</h2>
      {d.semaines.length === 0 && <p>Aucune semaine terminée pour le moment.</p>}
      {d.semaines.map((x, i) => <p key={i}>Semaine du {date(x.sem)} – {x.gen ? '★ ' : ''}{x.uni} : {x.nom} ({x.pts} pts)</p>)}</>)}</>)
}
