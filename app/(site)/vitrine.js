'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { fileUrl } from '../../lib/img'
import Banniere from './banniere'
import { lienOk, lienTexte, waLien } from '../../lib/designs'
export default function Vitrine() {
  const [ads, setA] = useState(null), [ps, setP] = useState([])
  useEffect(() => { supabase.from('ads').select('*').order('id', { ascending: false }).then(r => setA(r.data || [])); supabase.from('partners').select('*').order('nom').then(r => setP(r.data || [])) }, [])
  return (<>{ads && ads.length > 0 ? ads.map(a => <Banniere key={a.id} a={a} />)
    : ads && <div className="pub slot"><small>Espace publicitaire</small><h2>Votre publicité ici</h2><p>Faites connaître votre marque, votre école ou votre événement à des milliers d’étudiants du Bénin.</p></div>}
    {ps.length > 0 && <h2>Nos partenaires</h2>}
    <div className="two">{ps.map(p => (<div className="card part" key={p.id}>{p.logo && <img src={fileUrl(supabase, p.logo)} alt="" style={{ height: 48 }} />}<b>{p.nom}</b>{p.description && <p style={{ whiteSpace: 'pre-line' }}>{p.description}</p>}
      {(p.lien || p.whatsapp) && <div className="liens">{p.lien && <a className="lien" href={lienOk(p.lien)} target="_blank" rel="noopener">🔗 {lienTexte(p.lien)}</a>}{p.whatsapp && <a className="lien wa" href={waLien(p.whatsapp)} target="_blank" rel="noopener">💬 WhatsApp : {p.whatsapp}</a>}</div>}</div>))}</div></>)
}
