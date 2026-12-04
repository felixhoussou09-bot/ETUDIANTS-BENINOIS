'use client'
import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
export default function Seance() {
  const [q, setQ] = useState(null), [st, setSt] = useState(null), [msg, setMsg] = useState(''), [now, setNow] = useState(Date.now())
  const [f, setF] = useState({ exercice: '', questions: '' }), [code, setCode] = useState(''), [txt, setTxt] = useState(''), [aut, setAut] = useState('')
  const call = async (fn, args) => { const { data, error } = await supabase.rpc(fn, args); setMsg(error ? error.message : ''); return error ? null : (data ?? true) }
  useEffect(() => { const p = new URLSearchParams(location.search); setQ({ id: p.get('id'), groupe: p.get('groupe') }); setCode(p.get('code') || '') }, [])
  const refresh = useCallback(async () => { if (q?.id) { const { data } = await supabase.rpc('seance_state', { p_id: q.id }); if (data) setSt(data) } }, [q])
  useEffect(() => { refresh(); const a = setInterval(refresh, 3000), b = setInterval(() => setNow(Date.now()), 1000); return () => { clearInterval(a); clearInterval(b) } }, [refresh])
  const s = st?.s, left = s ? Math.max(0, 180 - Math.floor((now - new Date(s.turn_started)) / 1000)) : 0
  useEffect(() => { if (s?.status === 'live' && s.phase === 'reponses' && left === 0) call('advance_turn', { p_id: q.id }).then(refresh) }, [left, s?.turn_index, s?.q_index])
  const act = async (fn, args) => { if (await call(fn, { p_id: q.id, ...args })) { setTxt(''); refresh() } }
  async function pdf() {
    const r = await call('get_recap', { p_id: q.id }); if (!r) return
    const { jsPDF } = await import('jspdf'); const d = new jsPDF(); let y = 20
    const w = (t, size = 11, b = false) => { d.setFontSize(size); d.setFont('helvetica', b ? 'bold' : 'normal'); d.splitTextToSize(String(t), 175).forEach(l => { if (y > 280) { d.addPage(); y = 20 } d.text(l, 15, y); y += size / 2 + 2 }) }
    w(r.groupe, 18, true); w(`${r.universite} - ${r.campus}`); w(`${r.etablissement} - ${r.niveau}`); w(`${r.date}, de ${r.debut} à ${r.fin}`)
    w('Participants : ' + r.participants.join(', ')); y += 4; w('Exercice du jour : ' + r.exercice, 12, true); y += 2
    r.questions.forEach((x, i) => { w(`Question ${i + 1} : ${x.texte}`, 12, true); w('On retient que ' + x.retient); y += 3 })
    d.save(`${r.groupe}.pdf`)
  }
  if (!q) return null
  if (q.groupe) return (<form onSubmit={async e => { e.preventDefault(); const id = await call('create_session', { p_group: q.groupe, p_exercice: f.exercice, p_questions: f.questions.split('\n').map(x => x.trim()).filter(Boolean) }); if (id) location.href = '/seance?id=' + id }}>
    <h1>Nouvelle séance</h1><label>Exercice du jour</label><input value={f.exercice} onChange={e => setF({ ...f, exercice: e.target.value })} required />
    <label>Questions (une par ligne)</label><textarea rows={6} style={{ width: '100%' }} value={f.questions} onChange={e => setF({ ...f, questions: e.target.value })} required />
    <button>Créer la séance</button><p className="err">{msg}</p></form>)
  if (!q.id) return (<form onSubmit={async e => { e.preventDefault(); const id = await call('join_session', { p_code: code }); if (id) location.href = '/seance?id=' + id }}>
    <h1>Entrer dans une séance</h1><label>Code de la séance</label><input value={code} onChange={e => setCode(e.target.value)} required /><button>Entrer</button><p className="err">{msg}</p></form>)
  if (!st) return <p>Chargement…</p>
  const cur = st.questions?.[0], mem = st.members, who = mem[s.turn_index], mine = who?.id === st.me
  const ans = st.answers.filter(a => a.q === cur?.id), yes = st.votes.filter(v => v.ok).length, myVote = st.votes.find(v => v.u === st.me)
  return (<><h1>{st.groupe}</h1><div className="card"><b>Exercice du jour :</b> {s.exercice}</div>
    {s.status === 'attente' && (<><p>Code de la séance : <b>{s.code}</b><br />Lien : {location.origin}/seance?code={s.code}</p>
      <p>Présents ({mem.length}) : {mem.map(m => m.nom).join(', ')}</p>{st.admin && <button onClick={() => act('start_session')}>Commencer</button>}</>)}
    {s.status === 'live' && cur && (<><h2>Question {s.q_index}/{st.total_questions}</h2><p>{cur.texte}</p>
      <div className="card"><b>Tableau</b>{ans.length === 0 && <p>Aucune réponse pour le moment.</p>}
        {ans.map((a, i) => <p key={i}><b>{a.nom}{a.kind === 'remarque' ? ' (remarque)' : ''} :</b> {a.texte}</p>)}</div>
      {s.phase === 'reponses' && (<><p>Tour de <b>{who?.nom}</b> – {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
        {mine && (<><textarea rows={3} style={{ width: '100%' }} value={txt} onChange={e => setTxt(e.target.value)} />
          <button onClick={() => act('post_answer', { p_texte: txt })}>Envoyer</button>
          <button className="alt" onClick={() => act('advance_turn')}>{ans.some(a => a.nom === st.members.find(m => m.id === st.me)?.nom.split(' ')[0]) ? 'Terminer mon tour' : 'Passer'}</button></>)}
        {st.admin && !mine && <button className="alt" onClick={() => act('advance_turn')}>Passer le tour</button>}</>)}
      {s.phase === 'retient' && (st.admin ? (<><label>On retient que…</label><textarea rows={3} style={{ width: '100%' }} value={txt} onChange={e => setTxt(e.target.value)} />
        <label>Proposition retenue de</label><select value={aut} onChange={e => setAut(e.target.value)}><option value="">Personne</option>{mem.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}</select><button onClick={() => act('set_retient', { p_texte: txt, p_auteur: aut || null })}>Proposer au vote</button></>) : <p>L’administrateur rédige ce que le groupe retient…</p>)}
      {s.phase === 'vote' && (<><div className="card"><b>On retient que</b> {cur.retient}</div>
        <button className="alt" onClick={() => act('vote', { p_ok: true })}>Oui{myVote?.ok === true ? ' ✓' : ''}</button>
        <button className="alt" onClick={() => act('vote', { p_ok: false })}>Pas encore{myVote?.ok === false ? ' ✓' : ''}</button>
        <p>{yes}/{mem.length} Oui</p>
        {myVote?.ok === false && (<><textarea rows={2} style={{ width: '100%' }} value={txt} onChange={e => setTxt(e.target.value)} placeholder="Ce qui vous gêne" />
          <button className="alt" onClick={() => act('post_answer', { p_texte: txt })}>Envoyer ma remarque</button></>)}
        {st.admin && (<><label>Corriger le texte</label><textarea rows={2} style={{ width: '100%' }} value={txt} onChange={e => setTxt(e.target.value)} />
          <label>Proposition retenue de</label><select value={aut} onChange={e => setAut(e.target.value)}><option value="">Personne</option>{mem.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}</select><button className="alt" onClick={() => act('set_retient', { p_texte: txt, p_auteur: aut || null })}>Renvoyer au vote</button>
          <button disabled={yes < mem.length} onClick={() => act('next_question')}>Question suivante</button></>)}</>)}</>)}
    {s.status === 'termine' && (<><p>Séance terminée.</p>{st.admin && <button onClick={pdf}>Télécharger le PDF</button>}</>)}
    <p className="err">{msg}</p></>)
}
