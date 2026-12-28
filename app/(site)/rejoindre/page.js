'use client'
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { fr } from '../../../lib/erreurs'
export default function Rejoindre() {
  const [code, setCode] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const started = useRef(false)
  async function submit(value = code) {
    const clean = value.trim().toUpperCase()
    if (!clean || busy) return
    setBusy(true); setMsg('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setBusy(false); location.href = `/connexion?redirect=${encodeURIComponent(`/rejoindre?code=${clean}`)}`; return }
    const { error } = await supabase.rpc('join_group', { p_code: clean })
    setBusy(false)
    if (error) setMsg(fr(error.message)); else location.href = '/groupes'
  }
  useEffect(() => {
    const value = new URLSearchParams(location.search).get('code') || ''
    setCode(value)
    if (value && !started.current) { started.current = true; supabase.auth.getUser().then(({ data: { user } }) => { if (user) submit(value); else location.href = `/connexion?redirect=${encodeURIComponent(`/rejoindre?code=${value.trim().toUpperCase()}`)}` }) }
  }, [])
  return (<form onSubmit={e => { e.preventDefault(); submit() }}><h1>Rejoindre un groupe</h1>
    <p>Ouvrez le lien d’invitation reçu ou saisissez le code du groupe.</p>
    <label>Code d’invitation</label><input value={code} onChange={e => setCode(e.target.value.toUpperCase())} required />
    <button disabled={busy}>{busy ? 'Connexion au groupe…' : 'Rejoindre le groupe'}</button><p className="err">{msg}</p>
    <p><a href={`/connexion?redirect=${encodeURIComponent(`/rejoindre?code=${code}`)}`}>Se connecter pour rejoindre</a></p></form>)
}
