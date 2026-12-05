'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { Sel } from '../../../lib/ui'
export default function Etudiants() {
  const [f, setF] = useState({ q: '', univ: '', inst: '', niveau: '', filiere: '' }), [d, setD] = useState({ u: [], i: [], l: [] }), [rows, setR] = useState(null)
  useEffect(() => {
    Promise.all([supabase.from('universities').select('id,nom').order('nom'), supabase.from('institutions').select('id,nom').order('nom'), supabase.from('levels').select('id,label').order('ordre')])
      .then(([u, i, l]) => setD({ u: u.data || [], i: i.data || [], l: l.data || [] }))
  }, [])
  const set = k => v => setF(p => ({ ...p, [k]: v }))
  async function go(e) {
    e.preventDefault()
    const { data } = await supabase.rpc('rechercher_etudiants', { p_q: f.q, p_univ: f.univ ? +f.univ : null, p_inst: f.inst ? +f.inst : null, p_niveau: f.niveau ? +f.niveau : null, p_filiere: f.filiere })
    setR(data || [])
  }
  const Opt = ({ l, v, on, items }) => (<><label>{l}</label><select value={v} onChange={e => on(e.target.value)}><option value="">Tous</option>{items.map(i => <option key={i.id} value={i.id}>{i.nom || i.label}</option>)}</select></>)
  return (<><form onSubmit={go}><h1>Trouver des étudiants</h1>
    <label>Nom ou prénom</label><input value={f.q} onChange={e => set('q')(e.target.value)} />
    <Opt l="Université" v={f.univ} on={set('univ')} items={d.u} /><Opt l="École, institut ou faculté" v={f.inst} on={set('inst')} items={d.i} />
    <Opt l="Niveau" v={f.niveau} on={set('niveau')} items={d.l} /><label>Filière</label><input value={f.filiere} onChange={e => set('filiere')(e.target.value)} />
    <button>Rechercher</button></form>
    {rows && rows.length === 0 && <p>Aucun étudiant trouvé.</p>}
    {rows && rows.map((r, i) => <div className="card" key={i}><b>{r.nom}</b><br />{r.universite} – {r.etablissement}<br />{r.niveau}{r.filiere ? ' – ' + r.filiere : ''}</div>)}
    <p>Pour inviter un étudiant dans votre groupe, envoyez-lui le lien ou le code d’invitation depuis la page Mes groupes.</p></>)
}
