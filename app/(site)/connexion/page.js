'use client'
import { useState } from 'react'
import { supabase } from '../../../lib/supabase'
export default function Connexion() {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [msg, setMsg] = useState('')
  async function submit(e) {
    e.preventDefault()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setMsg('Email ou mot de passe incorrect.'); else { const next = new URLSearchParams(location.search).get('redirect'); location.href = next && next.startsWith('/') && !next.startsWith('//') ? next : '/' }
  }
  return (<form onSubmit={submit}><h1>Se connecter</h1>
    <label>Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
    <label>Mot de passe</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
    <button>Se connecter</button><p className="err">{msg}</p><p><a href="/inscription">Créer mon compte</a></p></form>)
}
