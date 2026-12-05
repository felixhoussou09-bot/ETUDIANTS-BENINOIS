'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { fr } from '../../../lib/erreurs'
export default function Defis() {
  const [id, setId] = useState(null), [list, setList] = useState(null), [st, setSt] = useState(null), [res, setRes] = useState([]), [txt, setTxt] = useState(''), [left, setLeft] = useState(0), [msg, setMsg] = useState(''), [hid, setHid] = useState(false)
  useEffect(() => { setId(new URLSearchParams(location.search).get('id')) }, [])
  useEffect(() => { supabase.rpc('mes_defis').then(r => setList(r.data || [])) }, [])
  const load = async () => {
    if (!id) return; const { data, error } = await supabase.rpc('defi_etat', { p_id: +id }); if (error) return setMsg(fr(error.message))
    setSt(data); setLeft(data.restant ?? 0); setTxt('')
    if (data.status === 'termine') setRes((await supabase.rpc('defi_resultats', { p_id: +id })).data || [])
  }
  useEffect(() => { load() }, [id])
  useEffect(() => { const t = setInterval(() => setLeft(l => Math.max(0, l - 1)), 1000); const v = () => setHid(document.hidden); document.addEventListener('visibilitychange', v); return () => { clearInterval(t); document.removeEventListener('visibilitychange', v) } }, [])
  useEffect(() => { if (st && !st.done && st.status === 'ouvert' && left === 0 && st.texte) load() }, [left])
  async function answer(e) { e.preventDefault(); const { error } = await supabase.rpc('defi_repondre', { p_id: +id, p_texte: txt }); if (error) setMsg(fr(error.message)); else load() }
  async function certificat() {
    const { data, error } = await supabase.rpc('mon_certificat', { p_id: +id }); if (error) return setMsg(fr(error.message))
    const { jsPDF } = await import('jspdf'), QR = (await import('qrcode')).default, d = new jsPDF({ orientation: 'landscape' })
    const titre = data.kind === 'distinction' ? 'Certificat de distinction' : 'Certificat de participation'
    const place = ['', 'Champion (1re place)', 'Deuxième place', 'Troisième place'][data.rang] || ''
    d.setFont('helvetica', 'bold'); d.setFontSize(28); d.text(titre, 148, 40, { align: 'center' })
    d.setFontSize(20); d.text(data.nom, 148, 70, { align: 'center' }); d.setFont('helvetica', 'normal'); d.setFontSize(14)
    d.text(data.univ, 148, 82, { align: 'center' }); d.text('Défi : ' + data.defi, 148, 100, { align: 'center' })
    d.text(`Classement : ${data.rang}${place ? ' - ' + place : ''}   Score : ${data.score}`, 148, 112, { align: 'center' })
    d.text('Délivré le ' + data.date + '   N° ' + data.num, 148, 128, { align: 'center' })
    d.addImage(await QR.toDataURL(location.origin + '/verifier?num=' + data.num), 'PNG', 20, 140, 40, 40)
    d.setFontSize(10); d.text('Certificat délivré par la plateforme Étudiants du Bénin. Il ne constitue pas un diplôme universitaire officiel.', 70, 165); d.save(data.num + '.pdf')
  }
  if (!id) return (<><h1>Défis</h1>{!list ? <p>Chargement…</p> : list.length === 0 && <p>Aucun défi pour le moment.</p>}
    {(list || []).map(x => <div className="card" key={x.id}><b>{x.titre}</b> – {x.status === 'ouvert' ? 'ouvert' : 'terminé'} ({x.seconds} s par question){x.done ? ' – score ' + x.score : ''}<br />
      <a href={'/defis?id=' + x.id}><button className="alt">{x.status === 'ouvert' ? (x.done ? 'Voir' : 'Jouer') : 'Résultats'}</button></a></div>)}</>)
  if (!st) return <p>Chargement… <span className="err">{msg}</span></p>
  if (st.status === 'termine') return (<><h1>{st.titre}</h1>{res.map((r, i) => <p key={i}><b>{r.rang}.</b> {r.nom} – {r.univ} – {r.score} pts {r.badge ? '· badge ' + r.badge : ''}</p>)}
    <button onClick={certificat}>Télécharger mon certificat</button><p className="err">{msg}</p></>)
  if (st.done) return <><h1>{st.titre}</h1><p>Défi terminé. Votre score : {st.score}/{st.total}. Les résultats seront publiés à la fin du défi.</p></>
  return (<div className="defi"><h1>{st.titre}</h1><p>Question {st.pos}/{st.total} – <b>{left} s</b></p>
    {hid ? <div className="card">Revenez sur la page pour voir la question.</div> : (<form onSubmit={answer} onCopy={e => e.preventDefault()} onContextMenu={e => e.preventDefault()}>
      <p className="nocopy" style={{ fontSize: 20 }}>{st.texte}</p><label>Votre réponse</label><input value={txt} onChange={e => setTxt(e.target.value)} autoFocus /><button>Valider</button></form>)}
    <p className="err">{msg}</p><small>Les protections contre les copies et captures limitent la triche mais ne la rendent pas impossible.</small></div>)
}
