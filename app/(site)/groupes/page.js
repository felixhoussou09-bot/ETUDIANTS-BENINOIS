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
  }
  useEffect(() => { load() }, [])
  // Vérifie toutes les 5 secondes si une salle est ouverte
  useEffect(() => {
    if (!groups) return
    const voir = async () => { const ids = await Promise.all(groups.map(g => supabase.rpc('salle_en_cours', { p_group: g.id }))); setRooms(Object.fromEntries(groups.map((g, i) => [g.id, ids[i].data]))) }
    voir(); const t = setInterval(voir, 5000); return () => clearInterval(t)
  }, [groups])
  async function entrer(id) {
    const { data, error } = await supabase.rpc('entrer_salle', { p_group: id })
    if (error) return setMsg(fr(error.message))
    location.href = '/seance?id=' + data
  }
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
  const link = id => `${location.origin}/rejoindre?code=${inv[id]}`
  return (<><h1>Mes groupes</h1>
    {groups.length === 0 && <p>Vous n'avez pas encore de groupe. Créez-en un ci-dessous ou rejoignez-en un avec un code.</p>}
    {groups.map(g => (<div className="card" key={g.id}>
      <b>{g.nom}</b> – {g.matiere} ({g.max_members} étudiants max)
      {g.admin_id === me && !g.closed && (<div>
        <button className="alt" onClick={() => invite(g.id)}>Code d’invitation du groupe</button>
        <button className="alt" onClick={() => close(g.id)}>Fermer le groupe</button><a href={`/seance?groupe=${g.id}`}>Ouvrir une salle d’étude</a></div>)}
      {rooms[g.id] ? <p><button onClick={() => entrer(g.id)}>Entrer dans la salle</button></p> : <p><small>Aucune salle n’est ouverte.</small></p>}
      {inv[g.id] && (<p>Code : <b>{inv[g.id]}</b><br />Lien : {link(g.id)}<br />
        <button className="alt" onClick={() => navigator.clipboard.writeText(link(g.id))}>Copier le lien</button>
        <small> Même code pour tous les membres, jusqu’à ce que le groupe soit complet.</small></p>)}
    </div>))}
    <form onSubmit={create}><h2>Créer un groupe</h2>
      <label>Nom du groupe</label><input value={f.nom} onChange={e => setF({ ...f, nom: e.target.value })} required />
      <label>Matière</label><input value={f.matiere} onChange={e => setF({ ...f, matiere: e.target.value })} required />
      <label>Nombre d'étudiants (2 à 20)</label><input type="number" min="2" max="20" value={f.max} onChange={e => setF({ ...f, max: e.target.value })} required />
      <button>Créer le groupe</button></form><p className="err">{msg}</p></>)
}
