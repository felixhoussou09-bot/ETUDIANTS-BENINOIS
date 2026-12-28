'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
export default function Nav() {
  const [u, setU] = useState(null), [o, setO] = useState(false)
  useEffect(() => { supabase.auth.getSession().then(({ data }) => setU(data.session)); const { data: l } = supabase.auth.onAuthStateChange((_e, s) => setU(s)); return () => l.subscription.unsubscribe() }, [])
  const out = u ? <button className="out" onClick={async () => { await supabase.auth.signOut(); location.href = '/' }}>Se déconnecter</button> : <a className="out" href="/connexion">Se connecter</a>
  return (<><nav className={o ? 'open' : ''}><a href="/">Accueil</a><a href="/groupes">Mes groupes</a><a href="/rejoindre">Rejoindre</a><a href="/quiz">Quiz</a><a href="/defis">Défis</a><a href="/etudiants">Étudiants</a>
    <a href="/profil">Mon profil</a><a href="/classement">Classements</a><a href="/tableau-honneur">Tableau d’honneur</a><span className="mout">{out}</span></nav>
    {u && <a className="bell" href="/notifications" aria-label="Notifications" title="Notifications"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 22a2.5 2.5 0 002.4-2h-4.8A2.5 2.5 0 0012 22zm7-6V11a7 7 0 00-5.5-6.8V3a1.5 1.5 0 00-3 0v1.2A7 7 0 005 11v5l-2 2v1h18v-1z" /></svg></a>}
    <span className="dout">{out}</span>
    <button className="burger" aria-label="Menu" aria-expanded={o} onClick={() => setO(!o)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">{o ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg></button></>)
}
