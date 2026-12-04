'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
export default function Profil() {
  const [b, setB] = useState(null), [nom, setNom] = useState('')
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { location.href = '/connexion'; return }
      const p = await supabase.from('profiles').select('prenom,nom').eq('id', user.id).single()
      setNom(p.data ? p.data.prenom + ' ' + p.data.nom : '')
      setB((await supabase.rpc('mes_badges')).data)
    })
  }, [])
  if (!b) return <p>Chargement…</p>
  const L = [['merite', 'Badge de mérite (étudiant de la semaine)'], ['or', 'Badge Or'], ['argent', 'Badge Argent'], ['bronze', 'Badge Bronze']]
  return (<><h1>{nom}</h1><p>{b.total} point(s) au total</p>
    {L.map(([k, l]) => <div className="card" key={k}><b>{l}</b> : {b[k]}</div>)}
    <p>Les badges sont comptés sur les semaines terminées, dans votre université.</p></>)
}
