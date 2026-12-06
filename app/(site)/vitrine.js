'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { fileUrl } from '../../lib/img'
import Banniere from './banniere'
import { lienOk } from '../../lib/designs'
export default function Vitrine() {
  const [ads, setA] = useState(null), [ps, setP] = useState([])
  useEffect(() => { supabase.from('ads').select('*').order('id', { ascending: false }).then(r => setA(r.data || [])); supabase.from('partners').select('*').order('nom').then(r => setP(r.data || [])) }, [])
  const L = ({ h, c }) => h ? <a href={lienOk(h)} target="_blank" rel="noopener" style={{ color: 'inherit' }}>{c}</a> : c
  return (<>{ads && ads.length > 0 ? ads.map(a => <Banniere key={a.id} a={a} />)
    : ads && <div className="pub slot"><small>Espace publicitaire</small><h2>Votre publicité ici</h2><p>Faites connaître votre marque, votre école ou votre événement à des milliers d’étudiants du Bénin.</p></div>}
    {ps.length > 0 && <h2>Nos partenaires</h2>}
    <div className="two">{ps.map(p => (<div className="card" key={p.id}><L h={p.lien} c={<>{p.logo && <img src={fileUrl(supabase, p.logo)} alt="" style={{ height: 48 }} />}<br /><b>{p.nom}</b><br />{p.description}</>} /></div>))}</div></>)
}
