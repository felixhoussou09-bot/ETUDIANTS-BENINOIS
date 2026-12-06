'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Sel } from '../../lib/ui'
import { fr } from '../../lib/erreurs'
export default function Completer({ edit = false, onClose }) {
  const [f, setF] = useState({ uni: '', campus: '', inst: '', level: '', filiere: '' }), [d, setD] = useState({ unis: [], campuses: [], insts: [], levels: [] }), [msg, setMsg] = useState('')
  const put = (k, v) => setD(p => ({ ...p, [k]: v || [] }))
  const pick = (k, reset = []) => v => setF(p => ({ ...p, [k]: v, ...Object.fromEntries(reset.map(r => [r, ''])) }))
  const lvl = d.levels.find(l => String(l.id) === f.level)
  useEffect(() => { supabase.from('universities').select('id,nom').order('nom').then(r => put('unis', r.data)); supabase.from('levels').select('id,label,has_filiere,doctoral').order('ordre').then(r => put('levels', r.data)) }, [])
  useEffect(() => { if (f.uni) supabase.from('campuses').select('id,nom').eq('university_id', f.uni).then(r => put('campuses', r.data)); else put('campuses') }, [f.uni])
  useEffect(() => { if (f.campus) supabase.from('institutions').select('id,nom,doctoral').eq('campus_id', f.campus).order('nom').then(r => put('insts', r.data)); else put('insts') }, [f.campus])
  async function submit(e) {
    e.preventDefault(); setMsg('')
    const { error } = await supabase.rpc('completer_mon_profil', { p_institution: +f.inst, p_level: +f.level, p_filiere: f.filiere })
    if (error) return setMsg(fr(error.message)); location.reload()
  }
  return (<form onSubmit={submit} style={{ maxWidth: 'none' }}><h2 style={{ marginTop: 0 }}>{edit ? 'Modifier mon profil' : 'Complétez votre profil'}</h2>
    <p>{edit ? 'Choisissez votre nouvelle université, votre établissement, votre niveau et votre filière. Vos points sont conservés.' : 'Choisissez votre établissement pour apparaître dans les classements et le tableau d’honneur. Vos points sont conservés.'}</p>
    <Sel label="Université" value={f.uni} onChange={pick('uni', ['campus', 'inst', 'level'])} items={d.unis} />
    <Sel label="Campus" value={f.campus} onChange={pick('campus', ['inst', 'level'])} items={d.campuses} disabled={!f.uni} />
    <Sel label="École, institut ou faculté" value={f.inst} onChange={pick('inst', ['level'])} items={d.insts} disabled={!f.campus} />
    <Sel label="Niveau d'études" value={f.level} onChange={pick('level', ['filiere'])} items={d.levels.filter(l => !!l.doctoral === !!d.insts.find(i => String(i.id) === f.inst)?.doctoral)} disabled={!f.inst} />
    {lvl?.has_filiere && <><label>Filière (écrivez-la vous-même)</label><input value={f.filiere} onChange={e => pick('filiere')(e.target.value)} required /></>}
    <button>Enregistrer</button>{onClose && <button type="button" className="alt" onClick={onClose}>Annuler</button>}<p className="err">{msg}</p></form>)
}
