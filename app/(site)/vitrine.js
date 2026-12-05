'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { fileUrl } from '../../lib/img'
export default function Vitrine() {
  const [ads, setA] = useState([]), [ps, setP] = useState([]), [i, setI] = useState(0)
  useEffect(() => { supabase.from('ads').select('*').order('id', { ascending: false }).then(r => setA(r.data || [])); supabase.from('partners').select('*').order('nom').then(r => setP(r.data || [])) }, [])
  useEffect(() => { if (ads.length < 2) return; const t = setInterval(() => setI(x => (x + 1) % ads.length), 5000); return () => clearInterval(t) }, [ads])
  const L = ({ h, c }) => h ? <a href={h} target="_blank" rel="noopener" style={{ color: 'inherit' }}>{c}</a> : c
  const a = ads[i % Math.max(ads.length, 1)]
  return (<>{a ? (<div className="pub" key={a.id}><L h={a.lien} c={<><small>Publicité</small><h2>{a.titre}</h2><p>{a.description}</p>{a.image && <img className="pj" src={fileUrl(supabase, a.image)} alt="" />}</>} />
      {ads.length > 1 && <div className="dots">{ads.map((x, k) => <i key={x.id} className={k === i ? 'on' : ''} />)}</div>}</div>)
    : <div className="pub slot"><small>Espace publicitaire</small><h2>Votre publicité ici</h2><p>Faites connaître votre marque, votre école ou votre événement à des milliers d’étudiants du Bénin.</p></div>}
    {ps.length > 0 && <h2>Nos partenaires</h2>}
    <div className="two">{ps.map(p => (<div className="card" key={p.id}><L h={p.lien} c={<>{p.logo && <img src={fileUrl(supabase, p.logo)} alt="" style={{ height: 48 }} />}<br /><b>{p.nom}</b><br />{p.description}</>} /></div>))}</div></>)
}
