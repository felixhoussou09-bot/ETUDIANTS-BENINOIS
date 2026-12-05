'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
export default function Nav() {
  const [u, setU] = useState(null)
  useEffect(() => { supabase.auth.getSession().then(({ data }) => setU(data.session)); const { data: l } = supabase.auth.onAuthStateChange((_e, s) => setU(s)); return () => l.subscription.unsubscribe() }, [])
  return (<><nav><a href="/groupes">Mes groupes</a><a href="/rejoindre">Rejoindre</a><a href="/defis">Défis</a><a href="/notifications">Notifications</a><a href="/etudiants">Étudiants</a>
    <a href="/profil">Mon profil</a><a href="/classement">Classements</a><a href="/tableau-honneur">Tableau d’honneur</a></nav>
    {u ? <button className="out" onClick={async () => { await supabase.auth.signOut(); location.href = '/' }}>Se déconnecter</button> : <a className="out" href="/connexion">Se connecter</a>}</>)
}
