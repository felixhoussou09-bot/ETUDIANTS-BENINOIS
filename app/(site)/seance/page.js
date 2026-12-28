'use client'
import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../../../lib/supabase'
import { fr } from '../../../lib/erreurs'
import { upload, uploadAudio, fileUrl } from '../../../lib/img'
const Pj = ({ p }) => !p ? null : /\.(webm|m4a)$/.test(p) ? <audio controls src={fileUrl(supabase, p)} style={{ width: '100%', marginTop: 8 }} /> : p.endsWith('.pdf') ? <p><a href={fileUrl(supabase, p)} target="_blank">Ouvrir le PDF</a></p> : <img className="pj" src={fileUrl(supabase, p)} alt="" />
export default function Seance() {
  const [q, setQ] = useState(null), [st, setSt] = useState(null), [msg, setMsg] = useState(''), [now, setNow] = useState(Date.now())
  const [ex, setEx] = useState(''), [code, setCode] = useState(''), [txt, setTxt] = useState(''), [aut, setAut] = useState(''), [file, setFile] = useState(null), [rec, setRec] = useState(null), [audio, setAudio] = useState(null)
  const call = async (fn, args) => { const { data, error } = await supabase.rpc(fn, args); setMsg(error ? fr(error.message) : ''); return error ? null : (data ?? true) }
  useEffect(() => { const p = new URLSearchParams(location.search); setQ({ id: p.get('id'), groupe: p.get('groupe') }); setCode(p.get('code') || '') }, [])
  const refresh = useCallback(async () => { if (q?.id) { const { data } = await supabase.rpc('seance_state', { p_id: q.id }); if (data) setSt(data) } }, [q])
  useEffect(() => { refresh(); const a = setInterval(refresh, 3000), b = setInterval(() => setNow(Date.now()), 1000); return () => { clearInterval(a); clearInterval(b) } }, [refresh])
  const s = st?.s, left = s ? Math.max(0, 180 - Math.floor((now - new Date(s.turn_started)) / 1000)) : 0
  useEffect(() => { if (s?.status === 'live' && s.phase === 'reponses' && left === 0) call('advance_turn', { p_id: q.id }).then(refresh) }, [left, s?.turn_index, s?.q_index])
  const act = async (fn, args) => { if (await call(fn, { p_id: q.id, ...args })) { setTxt(''); setFile(null); refresh() } }
  async function record() {
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true }), ext = MediaRecorder.isTypeSupported('audio/webm') ? 'webm' : 'm4a'
      const mr = new MediaRecorder(st, { audioBitsPerSecond: 24000 }), parts = []
      mr.ondataavailable = e => parts.push(e.data)
      mr.onstop = async () => { st.getTracks().forEach(x => x.stop()); setRec(null); try { setAudio(await uploadAudio(supabase, new Blob(parts, { type: mr.mimeType || 'audio/' + ext }), ext)) } catch (e) { setMsg(fr(e.message)) } }
      mr.start(); setRec(mr); setTimeout(() => mr.state === 'recording' && mr.stop(), 60000)
    } catch { setMsg('Microphone indisponible.') }
  }
  const send = async () => {
    try {
      const items = []; if (file) items.push(await upload(supabase, file)); if (audio) items.push(audio); if (!items.length) items.push(null)
      for (let i = 0; i < items.length; i++) await act('post_answer', { p_texte: i === 0 ? txt : '', p_image: items[i] })
      setAudio(null)
    } catch (e) { setMsg(fr(e.message)) }
  }
  async function create(e) {
    e.preventDefault()
    try { const f = file ? await upload(supabase, file) : null; const id = await call('create_session', { p_group: q.groupe, p_exercice: ex, p_fichier: f }); if (id) location.href = '/seance?id=' + id } catch (x) { setMsg(fr(x.message)) }
  }
  async function pdf() {
    const r = await call('get_recap', { p_id: q.id }); if (!r) return
    const { jsPDF } = await import('jspdf'); const d = new jsPDF(); let y = 20
    const w = (t, size = 11, b = false) => { d.setFontSize(size); d.setFont('helvetica', b ? 'bold' : 'normal'); d.splitTextToSize(String(t), 175).forEach(l => { if (y > 280) { d.addPage(); y = 20 } d.text(l, 15, y); y += size / 2 + 2 }) }
    w(r.groupe, 18, true); w(`${r.universite} - ${r.campus}`); w(`${r.etablissement} - ${r.niveau}`); w(`${r.date}, de ${r.debut} à ${r.fin}`)
    w('Participants : ' + r.participants.join(', ')); y += 4; w('Exercice du jour : ' + (r.exercice || '(voir fichier joint)'), 12, true); y += 2
    r.questions.forEach((x, i) => { w(`Question ${i + 1} : ${x.texte}`, 12, true); w('On retient que ' + x.retient); y += 3 })
    const docs = r.documents || []
    if (docs.length) { y += 5; w('Documents utilisés pendant le travail', 13, true); docs.forEach((f, i) => { if (y > 270) { d.addPage(); y = 20 } const label = `${i + 1}. ${f.nom || 'Document joint'}`; d.setTextColor(0, 70, 150); d.text(label, 15, y); d.link(15, y - 4, Math.min(175, d.getTextWidth(label) + 2), 7, { url: fileUrl(supabase, f.chemin) }); d.setTextColor(0, 0, 0); y += 8 }) }
    d.save(`${r.groupe}.pdf`)
  }
  const Fi = <input type="file" accept="image/*" onChange={e => setFile(e.target.files[0] || null)} />
  if (!q) return null
  if (q.groupe) return (<form onSubmit={create}><h1>Ouvrir une salle d’étude</h1>
    <label>Exercice du jour</label><textarea rows={4} value={ex} onChange={e => setEx(e.target.value)} />
    <label>Fichier ou photo de l’exercice (photo réduite automatiquement à 255 Ko, PDF jusqu’à 2 Mo)</label>
    <input type="file" accept="image/*,application/pdf" onChange={e => setFile(e.target.files[0] || null)} />
    <button>Ouvrir la salle</button><p className="err">{msg}</p></form>)
  if (!q.id) return (<form onSubmit={async e => { e.preventDefault(); const id = await call('join_session', { p_code: code }); if (id) location.href = '/seance?id=' + id }}>
    <h1>Entrer dans une séance</h1><p>Cette page est réservée aux membres d’un groupe qui possèdent un code de séance.</p><label>Code de la séance</label><input value={code} onChange={e => setCode(e.target.value.toUpperCase())} required /><button>Entrer dans la séance</button><p className="err">{msg}</p><p>Vous avez un code d’invitation à un groupe ? <a href="/rejoindre">Rejoindre un groupe</a>.</p></form>)
  if (!st) return <p>Chargement…</p>
  const cur = st.questions[s.q_index - 1], mem = st.members, who = mem.find(m => m.id === s.queue?.[s.turn_index]), mine = who?.id === st.me
  const ans = cur ? st.answers.filter(a => a.q === cur.id) : [], yes = st.votes.filter(v => v.ok).length, myVote = st.votes.find(v => v.u === st.me)
  const Zone = ({ ph }) => (<><textarea rows={3} placeholder={ph} value={txt} onChange={e => setTxt(e.target.value)} />{Fi}<button className="alt" type="button" onClick={() => rec ? rec.stop() : record()}>{rec ? 'Arrêter l’enregistrement' : 'Message vocal (1 min max)'}</button>{audio && <small> Vocal prêt.</small>}</>)
  const Aut = (<><label>Proposition retenue de</label><select value={aut} onChange={e => setAut(e.target.value)}><option value="">Personne</option>{mem.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}</select></>)
  return (<><h1>{st.groupe}</h1><div className="card"><b>Exercice du jour</b><p>{s.exercice}</p><Pj p={s.fichier} /></div>
    {s.status === 'attente' && (<div className="card"><p>Code de la salle : <b>{s.code}</b><br />Lien : {location.origin}/seance?code={s.code}</p>
      <p>Présents ({mem.length}) : {mem.map(m => m.nom).join(', ')}</p>{st.admin && <button onClick={() => act('start_session')}>Commencer</button>}</div>)}
    {s.status === 'live' && s.phase === 'question' && (st.admin ? (<div className="card"><label>Question {s.q_index + 1}</label>
      <textarea rows={3} value={txt} onChange={e => setTxt(e.target.value)} /><button onClick={() => act('post_question', { p_texte: txt })}>Poser la question</button>
      {s.q_index > 0 && <button className="alt" onClick={() => act('finish_session')}>Terminer l’étude</button>}</div>) : <p>L’administrateur prépare la question suivante…</p>)}
    {s.status === 'live' && cur && s.phase !== 'question' && (<><h2>Question {s.q_index}</h2><p>{cur.texte}</p>
      <div className="card"><b>Tableau</b>{ans.length === 0 && <p>Aucune réponse pour le moment.</p>}
        {ans.map((a, i) => <div key={i}><b>{a.nom}{a.kind === 'remarque' ? ' (remarque)' : ''} :</b> {a.texte}<Pj p={a.img} /></div>)}</div>
      {s.phase === 'reponses' && (<><p>Tour de <b>{who?.nom}</b> – {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
        {mine && (<><Zone ph="Votre réponse" /><button onClick={send}>Envoyer</button><button className="alt" onClick={() => act('advance_turn')}>Terminer mon tour / Passer</button></>)}
        {st.admin && !mine && <button className="alt" onClick={() => act('advance_turn')}>Passer le tour</button>}</>)}
      {s.phase === 'retient' && (st.admin ? (<div className="card"><label>On retient que…</label><textarea rows={3} value={txt} onChange={e => setTxt(e.target.value)} />{Aut}
        <button onClick={() => act('set_retient', { p_texte: txt, p_auteur: aut || null })}>Proposer au vote</button></div>) : <p>L’administrateur rédige ce que le groupe retient…</p>)}
      {s.phase === 'vote' && (<><div className="card"><b>On retient que</b> {cur.retient}<p>🏅 Point pour : <b>{mem.find(m => m.id === cur.auteur_id)?.nom || 'personne'}</b>{mem.length < 3 && ' — moins de 3 étudiants dans la salle : aucun point ne sera donné.'}</p></div>
        <button className="alt" onClick={() => act('vote', { p_ok: true })}>Oui{myVote?.ok === true ? ' ✓' : ''}</button>
        <button className="alt" onClick={() => act('vote', { p_ok: false })}>Pas encore{myVote?.ok === false ? ' ✓' : ''}</button><p>{yes}/{mem.length} Oui</p>
        {myVote?.ok === false && (<><Zone ph="Ce qui vous gêne" /><button className="alt" onClick={send}>Envoyer ma remarque</button></>)}
        {st.admin && (<div className="card"><label>Corriger le texte</label><textarea rows={2} value={txt} onChange={e => setTxt(e.target.value)} />{Aut}
          <button className="alt" onClick={() => act('set_retient', { p_texte: txt, p_auteur: aut || null })}>Renvoyer au vote</button>
          <button disabled={yes < mem.length} onClick={() => act('next_question')}>Valider et continuer</button></div>)}</>)}</>)}
    {s.status === 'termine' && (<><p>Étude terminée.</p>{st.admin && <button onClick={pdf}>Télécharger les fichiers (compte rendu + pièces jointes)</button>}</>)}
    <p className="err">{msg}</p></>)
}
