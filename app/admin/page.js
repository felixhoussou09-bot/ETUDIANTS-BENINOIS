'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { fr } from '../../lib/erreurs'
import { DESIGNS } from '../../lib/designs'
import Banniere from '../(site)/banniere'
import { Sel } from '../../lib/ui'
import { upload } from '../../lib/img'
const S = [
  { t: 'universities', l: 'Universités' },
  { t: 'campuses', l: 'Campus', p: 'universities', c: 'university_id' },
  { t: 'institutions', l: 'Écoles, instituts et facultés', p: 'campuses', c: 'campus_id' }]
function Add({ s }) {
  const [opts, setO] = useState([]), [p, setP] = useState(''), [noms, setN] = useState(''), [m, setM] = useState('')
  useEffect(() => { if (s.p) supabase.from(s.p).select('id,nom').order('nom').then(r => setO(r.data || [])) }, [])
  async function go(e) {
    e.preventDefault()
    const rows = noms.split('\n').map(x => x.trim()).filter(Boolean).map(nom => ({ nom, ...(s.c ? { [s.c]: p } : {}) }))
    const { error } = await supabase.from(s.t).insert(rows)
    setM(error ? fr(error.message) : rows.length + ' ajouté(s).'); if (!error) setN('')
  }
  return (<form className="card" onSubmit={go}><b>{s.l}</b>
    {s.p && <Sel label={'Rattacher à (' + s.p + ')'} value={p} onChange={setP} items={opts} />}
    <label>Noms (un par ligne)</label><textarea rows={3} style={{ width: '100%' }} value={noms} onChange={e => setN(e.target.value)} required />
    <button>Ajouter</button><p>{m}</p></form>)
}
const Msg = ({ m }) => m ? <><p className={m.e ? 'err' : ''} style={m.e ? undefined : { color: 'var(--g)', fontWeight: 600 }}>{m.e || m.o}</p>{m.d && <p style={{ fontSize: 12, opacity: .7 }}>Détail technique : {m.d}</p>}</> : null
const res = (error, ok) => error ? { e: fr(error.message), d: [error.code, error.message].filter(Boolean).join(' – ') } : { o: ok }
function Diag() {
  const [bad, setBad] = useState([])
  useEffect(() => { (async () => { const out = []; for (const [t, l] of [['ads', 'publicités'], ['partners', 'partenaires'], ['seasons', 'saisons'], ['challenges', 'défis']]) { const r = await supabase.from(t).select('*', { head: true, count: 'exact' }).limit(1); if (r.error) out.push(l) } setBad(out) })() }, [])
  return bad.length ? <div className="card"><b className="err">Mise à jour de la base manquante pour : {bad.join(', ')}.</b><p>Lancez schema8.sql (publicités, partenaires) et schema9.sql (saisons, défis) dans le SQL Editor de Supabase.</p></div> : null
}
function Pubs() {
  const [ads, setA] = useState([]), [ps, setP] = useState([]), [ma, setMa] = useState(null), [ml, setMl] = useState(null), [mp, setMp] = useState(null), [mq, setMq] = useState(null), [k, setK] = useState(0)
  const E1 = { titre: '', description: '', lien: '', whatsapp: '', design: '' }, E2 = { nom: '', description: '', lien: '', whatsapp: '' }
  const [a, setAd] = useState(E1), [pa, setPa] = useState(E2), [fa, setFa] = useState(null), [fp, setFp] = useState(null), [ea, setEa] = useState(null), [ep, setEp] = useState(null)
  const load = async () => { setA((await supabase.from('ads').select('*').order('id', { ascending: false })).data || []); setP((await supabase.from('partners').select('*').order('id', { ascending: false })).data || []) }
  useEffect(() => { load() }, [])
  const up = async f => { if (!f) return null; try { return await upload(supabase, f) } catch (e) { throw new Error('IMG:' + (e.message || '')) } }
  const run = async (fn, set, ok, after) => { try { const { error } = await fn(); set(res(error, ok)); if (!error && after) after() } catch (e) { const m = String(e.message || ''); set({ e: m.startsWith('IMG:') ? 'Envoi de l’image refusé : ' + fr(m.slice(4)) : fr(m), d: m.replace('IMG:', 'image – ') }) } load() }
  const T = (o, set, k) => <input value={o[k]} onChange={e => set({ ...o, [k]: e.target.value })} />
  const TA = (o, set, k) => <textarea rows={3} value={o[k]} onChange={e => set({ ...o, [k]: e.target.value })} />
  const go = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  const resetA = () => { setAd(E1); setFa(null); setEa(null); setK(k + 1) }, resetP = () => { setPa(E2); setFp(null); setEp(null); setK(k + 1) }
  return (<><p><a href="/admin/quiz">📝 Créer ou modifier le quiz de la semaine</a></p><h2>Publicités</h2>
    <form id="form-pub" onSubmit={e => { e.preventDefault(); run(async () => { const b = { titre: a.titre, description: a.description, lien: a.lien }
      if (ea) return supabase.from('ads').update({ ...b, whatsapp: a.whatsapp || null, design: a.design || null, ...(fa ? { image: await up(fa) } : {}) }).eq('id', ea)
      return supabase.from('ads').insert({ ...b, ...(a.design ? { design: a.design } : {}), ...(a.whatsapp ? { whatsapp: a.whatsapp } : {}), image: await up(fa) }) }, setMa, ea ? 'Publicité modifiée.' : 'Publicité ajoutée. Elle s’affiche sur l’accueil.', resetA) }}>
      {ea && <p><b>Modification d’une publicité</b></p>}
      <label>Titre</label>{T(a, setAd, 'titre')}<label>Description</label>{TA(a, setAd, 'description')}<label>Lien externe (facultatif)</label>{T(a, setAd, 'lien')}
      <label>Numéro WhatsApp (facultatif)</label><input value={a.whatsapp} inputMode="tel" placeholder="Ex : 0149330921" onChange={e => setAd({ ...a, whatsapp: e.target.value })} />
      <label>Design de la bannière</label><select value={a.design} onChange={e => setAd({ ...a, design: e.target.value })}><option value="">Automatique</option>{DESIGNS.map(d => <option key={d.k} value={d.k}>{d.label}</option>)}</select>
      <div style={{ margin: '16px 0' }}><Banniere a={{ id: 0, design: a.design, titre: a.titre || 'Titre de la publicité', description: a.description || 'Aperçu de votre bannière', lien: a.lien, whatsapp: a.whatsapp }} /></div>
      <label>Image {ea && '(laisser vide pour garder l’actuelle)'}</label><input key={k} type="file" accept="image/*" onChange={e => setFa(e.target.files[0])} /><button>{ea ? 'Enregistrer les modifications' : 'Ajouter la publicité'}</button>{ea && <button type="button" className="alt" onClick={resetA}>Annuler</button>}<Msg m={ma} /></form>
    <h3>Historique des publicités ({ads.length})</h3>{ads.map(x => <div className="card" key={x.id}><b>{x.titre}</b> – {x.statut}<br />
      <select value={x.design || ''} onChange={e => run(() => supabase.from('ads').update({ design: e.target.value || null }).eq('id', x.id), setMl, 'Design modifié.')}><option value="">Design automatique</option>{DESIGNS.map(d => <option key={d.k} value={d.k}>{d.label}</option>)}</select><br />
      <button className="alt" onClick={() => { setAd({ titre: x.titre || '', description: x.description || '', lien: x.lien || '', whatsapp: x.whatsapp || '', design: x.design || '' }); setEa(x.id); setFa(null); go('form-pub') }}>Modifier</button>
      <button className="alt" onClick={() => run(() => supabase.from('ads').update({ statut: x.statut === 'publiee' ? 'suspendue' : 'publiee' }).eq('id', x.id), setMl, 'Statut modifié.')}>{x.statut === 'publiee' ? 'Suspendre' : 'Publier'}</button>
      <button className="alt" onClick={() => confirm('Supprimer définitivement cette publicité ?') && run(() => supabase.from('ads').delete().eq('id', x.id), setMl, 'Publicité supprimée.')}>Supprimer</button></div>)}<Msg m={ml} />
    <h2>Partenaires</h2>
    <form id="form-part" onSubmit={e => { e.preventDefault(); run(async () => { const b = { nom: pa.nom, description: pa.description, lien: pa.lien }
      if (ep) return supabase.from('partners').update({ ...b, whatsapp: pa.whatsapp || null, ...(fp ? { logo: await up(fp) } : {}) }).eq('id', ep)
      return supabase.from('partners').insert({ ...b, ...(pa.whatsapp ? { whatsapp: pa.whatsapp } : {}), logo: await up(fp) }) }, setMp, ep ? 'Partenaire modifié.' : 'Partenaire ajouté.', resetP) }}>
      {ep && <p><b>Modification d’un partenaire</b></p>}
      <label>Nom</label>{T(pa, setPa, 'nom')}<label>Description</label>{TA(pa, setPa, 'description')}<label>Lien externe (facultatif)</label>{T(pa, setPa, 'lien')}
      <label>Numéro WhatsApp (facultatif)</label><input value={pa.whatsapp} inputMode="tel" placeholder="Ex : 0149330921" onChange={e => setPa({ ...pa, whatsapp: e.target.value })} />
      <label>Logo {ep && '(laisser vide pour garder l’actuel)'}</label><input key={'p' + k} type="file" accept="image/*" onChange={e => setFp(e.target.files[0])} /><button>{ep ? 'Enregistrer les modifications' : 'Ajouter le partenaire'}</button>{ep && <button type="button" className="alt" onClick={resetP}>Annuler</button>}<Msg m={mp} /></form>
    <h3>Historique des partenaires ({ps.length})</h3>{ps.map(x => <div className="card" key={x.id}><b>{x.nom}</b> – {x.actif ? 'affiché' : 'masqué'}<br />
      <button className="alt" onClick={() => { setPa({ nom: x.nom || '', description: x.description || '', lien: x.lien || '', whatsapp: x.whatsapp || '' }); setEp(x.id); setFp(null); go('form-part') }}>Modifier</button>
      <button className="alt" onClick={() => run(() => supabase.from('partners').update({ actif: !x.actif }).eq('id', x.id), setMq, 'Partenaire modifié.')}>{x.actif ? 'Désactiver' : 'Activer'}</button>
      <button className="alt" onClick={() => confirm('Supprimer définitivement ce partenaire ?') && run(() => supabase.from('partners').delete().eq('id', x.id), setMq, 'Partenaire supprimé.')}>Supprimer</button></div>)}<Msg m={mq} /></>)
}
function Defis() {
  const [cs, setC] = useState([]), [ss, setS] = useState([]), [ms, setMs] = useState(null), [md, setMd] = useState(null), [ml, setMl] = useState(null)
  const E = { titre: '', season: '', sec: 60, lignes: '' }, ES = { nom: '' }
  const [f, setF] = useState(E), [sf, setSf] = useState(ES)
  const load = async () => { setC((await supabase.from('challenges').select('*').order('id', { ascending: false })).data || []); setS((await supabase.from('seasons').select('*').order('id', { ascending: false })).data || []) }
  useEffect(() => { load() }, [])
  const run = async (p, set, ok, after) => { const { data, error } = await p; set(error ? { e: fr(error.message) } : { o: typeof ok === 'function' ? ok(data) : ok }); if (!error && after) after(); load() }
  return (<><h2>Saisons</h2><p>Une saison est une période (ex. « Saison 1 : décembre à février ») qui regroupe plusieurs défis. Elle sert seulement d’étiquette, vous pouvez créer un défi sans saison.</p>
    <form onSubmit={e => { e.preventDefault(); run(supabase.from('seasons').insert({ nom: sf.nom }), setMs, 'Saison créée.', () => setSf(ES)) }}>
      <label>Nom de la saison</label><input value={sf.nom} onChange={e => setSf({ ...sf, nom: e.target.value })} required /><button>Créer la saison</button><Msg m={ms} /></form>
    <h3>Historique des saisons ({ss.length})</h3>{ss.map(x => <p key={x.id}>{x.nom} <button className="alt" onClick={() => confirm('Supprimer cette saison ? Les défis resteront, sans saison.') && run(supabase.rpc('admin_supprimer_saison', { p_id: x.id }), setMs, 'Saison supprimée.')}>Supprimer</button></p>)}
    <h2>Défis interuniversitaires</h2><form onSubmit={e => { e.preventDefault(); run(supabase.rpc('admin_creer_defi', { p_titre: f.titre, p_season: f.season ? +f.season : null, p_seconds: +f.sec, p_lignes: f.lignes }), setMd, 'Défi créé en brouillon. Cliquez sur « Ouvrir » dans la liste ci-dessous pour le publier.', () => setF(E)) }}>
      <label>Titre du défi</label><input value={f.titre} onChange={e => setF({ ...f, titre: e.target.value })} required />
      <label>Saison (facultatif)</label><select value={f.season} onChange={e => setF({ ...f, season: e.target.value })}><option value="">Aucune</option>{ss.map(x => <option key={x.id} value={x.id}>{x.nom}</option>)}</select>
      <label>Secondes par question</label><input type="number" min="10" max="600" value={f.sec} onChange={e => setF({ ...f, sec: e.target.value })} />
      <label>Questions : une ligne « question =&gt; réponse attendue »</label><textarea rows={6} value={f.lignes} onChange={e => setF({ ...f, lignes: e.target.value })} required /><button>Créer le défi</button><Msg m={md} /></form>
    <h3>Historique des défis ({cs.length})</h3>{cs.map(x => <div className="card" key={x.id}><b>{x.titre}</b> – {x.status} ({x.seconds} s) – créé le {new Date(x.created_at).toLocaleDateString('fr-FR')}<br />
      <button className="alt" onClick={() => run(supabase.rpc('admin_defi_inviter', { p_id: x.id }), setMl, n => n + ' participant(s) invité(s).')}>Inviter le meilleur de chaque campus</button>
      <button className="alt" onClick={() => run(supabase.rpc('admin_defi_statut', { p_id: x.id, p_statut: 'ouvert' }), setMl, 'Défi ouvert.')}>Ouvrir</button>
      <button className="alt" onClick={() => run(supabase.rpc('admin_defi_statut', { p_id: x.id, p_statut: 'termine' }), setMl, 'Défi terminé.')}>Terminer</button>
      <button className="alt" onClick={() => confirm('Supprimer définitivement ce défi, ses résultats et ses certificats ?') && run(supabase.rpc('admin_supprimer_defi', { p_id: x.id }), setMl, 'Défi supprimé.')}>Supprimer</button></div>)}<Msg m={ml} /></>)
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
  return (<><h1>Administration</h1><button className="alt" onClick={async () => { await supabase.auth.signOut(); location.reload() }}>Se déconnecter</button><Diag />{S.map(s => <Add key={s.t} s={s} />)}<Pubs /><Defis /></>)
}
