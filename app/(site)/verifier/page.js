'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
export default function Verifier() {
  const [c, setC] = useState(undefined)
  useEffect(() => { const n = new URLSearchParams(location.search).get('num') || ''; supabase.rpc('verifier_certificat', { p_num: n }).then(r => setC(r.data || null)) }, [])
  if (c === undefined) return <p>Vérification…</p>
  if (!c) return <><h1>Certificat introuvable</h1><p className="err">Ce numéro ne correspond à aucun certificat délivré par la plateforme.</p></>
  return (<><h1>Certificat authentique ✓</h1><div className="card"><b>{c.nom}</b><br />{c.univ}<br />Défi : {c.defi}<br />{c.kind === 'distinction' ? 'Distinction' : 'Participation'} – rang {c.rang} – score {c.score}<br />Délivré le {c.date} – N° {c.num}</div>
    <small>Ce certificat est délivré par la plateforme et n’est pas un diplôme universitaire officiel.</small></>)
}
