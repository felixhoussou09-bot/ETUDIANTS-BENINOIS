'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { fr } from '../../../lib/erreurs'
export default function Rejoindre() {
  const [code, setCode] = useState(''), [msg, setMsg] = useState('')
  useEffect(() => { setCode(new URLSearchParams(location.search).get('code') || '') }, [])
  async function submit(e) {
    e.preventDefault()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return setMsg("Connectez-vous d'abord, puis revenez sur ce lien.")
    const { error } = await supabase.rpc('join_group', { p_code: code })
    if (error) setMsg(fr(error.message)); else location.href = '/groupes'
  }
  return (<form onSubmit={submit}><h1>Rejoindre un groupe</h1>
    <label>Code d'invitation</label><input value={code} onChange={e => setCode(e.target.value)} required />
    <button>Rejoindre</button><p className="err">{msg}</p><p><a href="/connexion">Se connecter</a></p></form>)
}
