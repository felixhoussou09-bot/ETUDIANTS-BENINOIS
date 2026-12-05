'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
export default function Notifications() {
  const [rows, setR] = useState(null)
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { location.href = '/connexion'; return }
      const r = await supabase.from('notifications').select('*').order('id', { ascending: false }).limit(50); setR(r.data || [])
      await supabase.from('notifications').update({ lu: true }).eq('user_id', user.id).eq('lu', false)
    })
  }, [])
  if (!rows) return <p>Chargement…</p>
  return (<><h1>Notifications</h1>{rows.length === 0 && <p>Rien de nouveau.</p>}
    {rows.map(n => <div className="card" key={n.id}>{!n.lu && <b>Nouveau · </b>}{n.texte}<br /><small>{new Date(n.created_at).toLocaleString('fr-FR')}</small></div>)}</>)
}
