'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Sel } from '../../lib/ui'
import { upload } from '../../lib/img'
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
function Pubs() {
  const [ads, setA] = useState([]), [ps, setP] = useState([]), [m, setM] = useState('')
  const [a, setAd] = useState({ titre: '', description: '', lien: '', debut: '', fin: '' }), [pa, setPa] = useState({ nom: '', description: '', lien: '' }), [fa, setFa] = useState(null), [fp, setFp] = useState(null)
  const load = async () => { setA((await supabase.from('ads').select('*').order('id', { ascending: false })).data || []); setP((await supabase.from('partners').select('*').order('id', { ascending: false })).data || []) }
  useEffect(() => { load() }, [])
  const run = async fn => { try { const { error } = await fn(); setM(error ? error.message : ''); load() } catch (e) { setM(e.message) } }
  const T = (o, set, k) => <input value={o[k]} onChange={e => set({ ...o, [k]: e.target.value })} />
  return (<><h2>Publicités</h2>
    <form onSubmit={e => { e.preventDefault(); run(async () => supabase.from('ads').insert({ ...a, debut: a.debut || null, fin: a.fin || null, image: fa ? await upload(supabase, fa) : null })) }}>
      <label>Titre</label>{T(a, setAd, 'titre')}<label>Description</label>{T(a, setAd, 'description')}<label>Lien externe (facultatif)</label>{T(a, setAd, 'lien')}
      <label>Début</label><input type="date" value={a.debut} onChange={e => setAd({ ...a, debut: e.target.value })} /><label>Fin</label><input type="date" value={a.fin} onChange={e => setAd({ ...a, fin: e.target.value })} />
      <label>Image</label><input type="file" accept="image/*" onChange={e => setFa(e.target.files[0])} /><button>Ajouter la publicité</button></form>
    {ads.map(x => <div className="card" key={x.id}><b>{x.titre}</b> – {x.statut}<br />
      <button className="alt" onClick={() => run(() => supabase.from('ads').update({ statut: x.statut === 'publiee' ? 'suspendue' : 'publiee' }).eq('id', x.id))}>{x.statut === 'publiee' ? 'Suspendre' : 'Publier'}</button>
      <button className="alt" onClick={() => run(() => supabase.from('ads').delete().eq('id', x.id))}>Supprimer</button></div>)}
    <h2>Partenaires</h2>
    <form onSubmit={e => { e.preventDefault(); run(async () => supabase.from('partners').insert({ ...pa, logo: fp ? await upload(supabase, fp) : null })) }}>
      <label>Nom</label>{T(pa, setPa, 'nom')}<label>Description</label>{T(pa, setPa, 'description')}<label>Lien externe (facultatif)</label>{T(pa, setPa, 'lien')}
      <label>Logo</label><input type="file" accept="image/*" onChange={e => setFp(e.target.files[0])} /><button>Ajouter le partenaire</button></form>
    {ps.map(x => <div className="card" key={x.id}><b>{x.nom}</b> – {x.actif ? 'affiché' : 'masqué'}<br />
      <button className="alt" onClick={() => run(() => supabase.from('partners').update({ actif: !x.actif }).eq('id', x.id))}>{x.actif ? 'Désactiver' : 'Activer'}</button>
      <button className="alt" onClick={() => run(() => supabase.from('partners').delete().eq('id', x.id))}>Supprimer</button></div>)}
    <p className="err">{m}</p></>)
}
function Defis() {
  const [cs, setC] = useState([]), [ss, setS] = useState([]), [m, setM] = useState('')
  const [f, setF] = useState({ titre: '', season: '', sec: 60, lignes: '' }), [sf, setSf] = useState({ nom: '', debut: '', fin: '' })
  const load = async () => { setC((await supabase.from('challenges').select('*').order('id', { ascending: false })).data || []); setS((await supabase.from('seasons').select('*').order('id', { ascending: false })).data || []) }
  useEffect(() => { load() }, [])
  const run = async p => { const { data, error } = await p; setM(error ? error.message : (typeof data === 'number' ? data + ' participant(s) ajouté(s).' : '')); load() }
  return (<><h2>Saisons</h2><form onSubmit={e => { e.preventDefault(); run(supabase.from('seasons').insert({ nom: sf.nom, debut: sf.debut || null, fin: sf.fin || null })) }}>
      <label>Nom de la saison</label><input value={sf.nom} onChange={e => setSf({ ...sf, nom: e.target.value })} required />
      <label>Début</label><input type="date" value={sf.debut} onChange={e => setSf({ ...sf, debut: e.target.value })} /><label>Fin</label><input type="date" value={sf.fin} onChange={e => setSf({ ...sf, fin: e.target.value })} /><button>Créer la saison</button></form>
    {ss.map(x => <p key={x.id}>{x.nom} ({x.debut || '…'} → {x.fin || '…'})</p>)}
    <h2>Défis interuniversitaires</h2><form onSubmit={e => { e.preventDefault(); run(supabase.rpc('admin_creer_defi', { p_titre: f.titre, p_season: f.season ? +f.season : null, p_seconds: +f.sec, p_lignes: f.lignes })) }}>
      <label>Titre du défi</label><input value={f.titre} onChange={e => setF({ ...f, titre: e.target.value })} required />
      <label>Saison (facultatif)</label><select value={f.season} onChange={e => setF({ ...f, season: e.target.value })}><option value="">Aucune</option>{ss.map(x => <option key={x.id} value={x.id}>{x.nom}</option>)}</select>
      <label>Secondes par question</label><input type="number" min="10" max="600" value={f.sec} onChange={e => setF({ ...f, sec: e.target.value })} />
      <label>Questions : une ligne « question =&gt; réponse attendue »</label><textarea rows={6} value={f.lignes} onChange={e => setF({ ...f, lignes: e.target.value })} required /><button>Créer le défi</button></form>
    {cs.map(x => <div className="card" key={x.id}><b>{x.titre}</b> – {x.status} ({x.seconds} s)<br />
      <button className="alt" onClick={() => run(supabase.rpc('admin_defi_inviter', { p_id: x.id }))}>Inviter le meilleur de chaque campus</button>
      <button className="alt" onClick={() => run(supabase.rpc('admin_defi_statut', { p_id: x.id, p_statut: 'ouvert' }))}>Ouvrir</button>
      <button className="alt" onClick={() => run(supabase.rpc('admin_defi_statut', { p_id: x.id, p_statut: 'termine' }))}>Terminer</button></div>)}
    <p className="err">{m}</p></>)
}
function AdminLogin() {
  const [e, setE] = useState(''), [p, setP] = useState(''), [m, setM] = useState('')
  return (<form onSubmit={async x => { x.preventDefault(); const { error } = await supabase.auth.signInWithPassword({ email: e, password: p }); if (error) setM('Identifiants incorrects.'); else location.reload() }}>
    <h1>Connexion administrateur</h1><label>Email</label><input type="email" value={e} onChange={x => setE(x.target.value)} required />
    <label>Mot de passe</label><input type="password" value={p} onChange={x => setP(x.target.value)} required /><button>Se connecter</button><p className="err">{m}</p></form>)
}
export default function Admin() {
  const [ok, setOk] = useState(null)
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { setOk('login'); return }
      const { data } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single()
      setOk(!!data?.is_admin)
    })
  }, [])
  if (ok === null) return <p>Chargement…</p>
  if (ok === 'login') return <AdminLogin />
  if (!ok) return <p className="err">Cette page est réservée à l'administrateur général.</p>
  return (<><h1>Administration</h1><button className="alt" onClick={async () => { await supabase.auth.signOut(); location.reload() }}>Se déconnecter</button>{S.map(s => <Add key={s.t} s={s} />)}<Pubs /><Defis /></>)
}
