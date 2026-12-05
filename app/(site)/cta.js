'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
export default function Cta() {
  const [u, setU] = useState(undefined)
  useEffect(() => { supabase.auth.getSession().then(({ data }) => setU(data.session)) }, [])
  if (u === undefined) return null
  return u ? (<p><a href="/profil"><button>Mon profil</button></a><a href="/groupes"><button className="alt">Mes groupes</button></a></p>)
    : (<p><a href="/inscription"><button>Créer mon compte</button></a><a href="/connexion"><button className="alt">Se connecter</button></a></p>)
}
