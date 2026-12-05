'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { Sel } from '../../../lib/ui'
export default function Inscription() {
  const [f, setF] = useState({ nom: '', prenom: '', email: '', password: '', uni: '', campus: '', inst: '', level: '', filiere: '' })
  const [d, setD] = useState({ unis: [], campuses: [], insts: [], levels: [], filieres: [] })
  const [msg, setMsg] = useState('')
  const lvl = d.levels.find(l => String(l.id) === f.level)
  const put = (k, v) => setD(p => ({ ...p, [k]: v || [] }))
  const pick = (k, reset = []) => v => setF(p => ({ ...p, [k]: v, ...Object.fromEntries(reset.map(r => [r, ''])) }))
  useEffect(() => {
    supabase.from('universities').select('id,nom').order('nom').then(r => put('unis', r.data))
    supabase.from('levels').select('id,label,has_filiere,doctoral').order('ordre').then(r => put('levels', r.data))
  }, [])
  useEffect(() => { if (f.uni) supabase.from('campuses').select('id,nom').eq('university_id', f.uni).then(r => put('campuses', r.data)); else put('campuses') }, [f.uni])
  useEffect(() => { if (f.campus) supabase.from('institutions').select('id,nom,doctoral').eq('campus_id', f.campus).order('nom').then(r => put('insts', r.data)); else put('insts') }, [f.campus])
  useEffect(() => { if (f.inst && lvl?.has_filiere) supabase.from('filieres').select('id,nom').eq('institution_id', f.inst).order('nom').then(r => put('filieres', r.data)); else put('filieres') }, [f.inst, f.level])
  async function submit(e) {
    e.preventDefault(); setMsg('')
    const { data, error } = await supabase.auth.signUp({ email: f.email, password: f.password,
      options: { data: { nom: f.nom, prenom: f.prenom, institution_id: f.inst, level_id: f.level, filiere_id: lvl?.has_filiere ? f.filiere : '' } } })
    if (error) return setMsg(error.message)
    if (data.session) location.href = '/groupes'; else setMsg('Compte créé. Ouvrez le lien reçu par email, puis connectez-vous.')
  }
  const t = k => e => pick(k)(e.target.value)
  return (<form onSubmit={submit}><h1>Créer mon compte</h1>
    <label>Nom</label><input value={f.nom} onChange={t('nom')} required />
    <label>Prénom</label><input value={f.prenom} onChange={t('prenom')} required />
    <label>Email</label><input type="email" value={f.email} onChange={t('email')} required />
    <label>Mot de passe (6 caractères minimum)</label><input type="password" minLength={6} value={f.password} onChange={t('password')} required />
    <Sel label="Université" value={f.uni} onChange={pick('uni', ['campus', 'inst', 'filiere'])} items={d.unis} />
    <Sel label="Campus" value={f.campus} onChange={pick('campus', ['inst', 'filiere'])} items={d.campuses} disabled={!f.uni} />
    <Sel label="École, institut ou faculté" value={f.inst} onChange={pick('inst', ['filiere', 'level'])} items={d.insts} disabled={!f.campus} />
    <Sel label="Niveau d'études" value={f.level} onChange={pick('level', ['filiere'])} items={d.levels.filter(l => !!l.doctoral === !!d.insts.find(i => String(i.id) === f.inst)?.doctoral)} disabled={!f.inst} />
    {lvl?.has_filiere && <Sel label="Filière" value={f.filiere} onChange={pick('filiere')} items={d.filieres} disabled={!f.inst} />}
    <button>Créer mon compte</button><p className="err">{msg}</p></form>)
}
