'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { fileUrl } from '../../lib/img'
export default function Vitrine() {
  const [ads, setA] = useState([]), [ps, setP] = useState([])
  useEffect(() => { supabase.from('ads').select('*').order('id', { ascending: false }).then(r => setA(r.data || [])); supabase.from('partners').select('*').order('nom').then(r => setP(r.data || [])) }, [])
  const L = ({ h, c }) => h ? <a href={h} target="_blank" rel="noopener" style={{ color: 'inherit' }}>{c}</a> : c
  return (<>{ads.map(a => (<div className="pub" key={a.id}><L h={a.lien} c={<><h2>{a.titre}</h2><p>{a.description}</p>{a.image && <img className="pj" src={fileUrl(supabase, a.image)} alt="" />}</>} /></div>))}
    {ps.length > 0 && <h2>Nos partenaires</h2>}
    {ps.map(p => (<div className="card" key={p.id}><L h={p.lien} c={<>{p.logo && <img src={fileUrl(supabase, p.logo)} alt="" style={{ height: 48 }} />}<br /><b>{p.nom}</b><br />{p.description}</>} /></div>))}</>)
}
