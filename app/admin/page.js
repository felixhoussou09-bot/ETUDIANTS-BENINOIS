'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Sel } from '../../lib/ui'
const S = [
  { t: 'universities', l: 'Universités' },
  { t: 'campuses', l: 'Campus', p: 'universities', c: 'university_id' },
  { t: 'institutions', l: 'Écoles, instituts et facultés', p: 'campuses', c: 'campus_id' },
  { t: 'filieres', l: 'Filières', p: 'institutions', c: 'institution_id' }]
function Add({ s }) {
  const [opts, setO] = useState([]), [p, setP] = useState(''), [noms, setN] = useState(''), [m, setM] = useState('')
  useEffect(() => { if (s.p) supabase.from(s.p).select('id,nom').order('nom').then(r => setO(r.data || [])) }, [])
  async function go(e) {
    e.preventDefault()
    const rows = noms.split('\n').map(x => x.trim()).filter(Boolean).map(nom => ({ nom, ...(s.c ? { [s.c]: p } : {}) }))
    const { error } = await supabase.from(s.t).insert(rows)
    setM(error ? error.message : rows.length + ' ajouté(s).'); if (!error) setN('')
  }
  return (<form className="card" onSubmit={go}><b>{s.l}</b>
    {s.p && <Sel label={'Rattacher à (' + s.p + ')'} value={p} onChange={setP} items={opts} />}
    <label>Noms (un par ligne)</label><textarea rows={3} style={{ width: '100%' }} value={noms} onChange={e => setN(e.target.value)} required />
    <button>Ajouter</button><p>{m}</p></form>)
}
export default function Admin() {
  const [ok, setOk] = useState(null)
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { location.href = '/connexion'; return }
      const { data } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single()
      setOk(!!data?.is_admin)
    })
  }, [])
  if (ok === null) return <p>Chargement…</p>
  if (!ok) return <p className="err">Cette page est réservée à l'administrateur général.</p>
  return (<><h1>Administration</h1>{S.map(s => <Add key={s.t} s={s} />)}</>)
}
