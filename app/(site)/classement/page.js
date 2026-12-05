'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { Podium } from '../../../lib/ui'
const SC = [['general', 'Général'], ['universite', 'Mon université'], ['campus', 'Mon campus'], ['etablissement', 'Mon établissement'], ['filiere', 'Ma filière'], ['niveau', 'Mon niveau']]
export default function Classement() {
  const [sc, setSc] = useState('general'), [hebdo, setH] = useState(false), [rows, setR] = useState(null), [sem, setS] = useState([])
  useEffect(() => { supabase.rpc('classement', { p_scope: sc, p_hebdo: hebdo }).then(r => setR(r.data || [])) }, [sc, hebdo])
  useEffect(() => { supabase.rpc('etudiant_semaine').then(r => setS(r.data || [])) }, [])
  return (<><h1>Classements</h1>
    {sem.length > 0 && <div className="card"><b>Étudiants de la semaine</b>{sem.map((x, i) => <p key={i}>{x.general ? '★ Général – ' : ''}{x.universite} : {x.nom} ({x.pts} pts)</p>)}</div>}
    <div className="tabs">{SC.map(([k, l]) => <button key={k} className={sc === k ? 'on alt' : 'alt'} onClick={() => setSc(k)}>{l}</button>)}</div>
    <div className="tabs"><button className={!hebdo ? 'on alt' : 'alt'} onClick={() => setH(false)}>Total</button><button className={hebdo ? 'on alt' : 'alt'} onClick={() => setH(true)}>Cette semaine</button></div>
    {rows && rows.length === 0 && <p>Aucun point pour le moment.</p>}{rows && <Podium rows={rows} />}</>)
}
