'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { fr } from '../../../lib/erreurs'
export default function Groupes() {
  const [groups, setGroups] = useState(null), [me, setMe] = useState(null), [inv, setInv] = useState({}), [rooms, setRooms] = useState({}), [msg, setMsg] = useState('')
  const [f, setF] = useState({ nom: '', matiere: '', max: 10 })
  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { location.href = '/connexion'; return }
    setMe(user.id)
    const r = await supabase.from('group_members').select('groups(id,nom,matiere,max_members,admin_id,closed)')
    setGroups((r.data || []).map(x => x.groups).filter(g => g && !g.closed))
    const gs = (r.data || []).map(x => x.groups).filter(g => g && !g.closed); const ids = await Promise.all(gs.map(g => supabase.rpc('salle_en_cours', { p_group: g.id }))); setRooms(Object.fromEntries(gs.map((g, i) => [g.id, ids[i].data]).filter(x => x[1])))
  }
  useEffect(() => { load() }, [])
  async function create(e) {
    e.preventDefault()
    const { error } = await supabase.rpc('create_group', { p_nom: f.nom, p_matiere: f.matiere, p_max: Number(f.max) })
    setMsg(error ? fr(error.message) : '')
    if (!error) { setF({ nom: '', matiere: '', max: 10 }); load() }
  }
  async function invite(id) {
    const { data, error } = await supabase.rpc('create_invitation', { p_group: id })
    if (error) return setMsg(fr(error.message))
    setInv(p => ({ ...p, [id]: data }))
  }
  async function close(id) {
    if (!confirm('Fermer ce groupe pour toujours ?')) return
    const { error } = await supabase.rpc('close_group', { p_group: id })
    setMsg(error ? fr(error.message) : ''); load()
  }
  if (!groups) return <p>Chargement…</p>
  const link = id => `${location.origin}/rejoindre?code=${encodeURIComponent(inv[id])}`
  return (<><h1>Groupes</h1><div className="card"><h2>Que souhaitez-vous faire ?</h2><p><a href="#creer-groupe"><button>Créer un groupe</button></a> <a href="/rejoindre"><button className="alt">Rejoindre un groupe</button></a></p><small>Pour rejoindre un groupe, ouvrez le lien reçu ou saisissez son code d’invitation.</small></div>
    <h2>Mes groupes</h2>{groups.length === 0 && <p>Vous n'avez pas encore de groupe. Créez-en un ou rejoignez-en un avec une invitation.</p>}
    {groups.map(g => (<div className="card" key={g.id}>
      <b>{g.nom}</b> – {g.matiere} ({g.max_members} étudiants max)
      <div className="actions">{g.admin_id === me && !g.closed && <><button className="alt" onClick={() => invite(g.id)}>Inviter des membres</button><button className="alt" onClick={() => close(g.id)}>Fermer le groupe</button><a href={`/seance?groupe=${g.id}`}><button>Ouvrir une séance</button></a></>}
      {rooms[g.id] && <a href={`/seance?id=${rooms[g.id]}`}><button>Entrer dans la séance en cours</button></a>}</div>
      {inv[g.id] && (<div className="card"><b>Invitation prête</b><p>Code : <b>{inv[g.id]}</b></p><button className="alt" onClick={() => navigator.clipboard.writeText(link(g.id))}>Copier le lien d’invitation</button><small> Le lien est utilisable une seule fois.</small></div>)}
    </div>))}
    <form id="creer-groupe" onSubmit={create}><h2>Créer un groupe</h2>
      <label>Nom du groupe</label><input value={f.nom} onChange={e => setF({ ...f, nom: e.target.value })} required />
      <label>Matière</label><input value={f.matiere} onChange={e => setF({ ...f, matiere: e.target.value })} required />
      <label>Nombre d'étudiants (2 à 20)</label><input type="number" min="2" max="20" value={f.max} onChange={e => setF({ ...f, max: e.target.value })} required />
      <button>Créer le groupe</button></form><p className="err">{msg}</p></>)
}
