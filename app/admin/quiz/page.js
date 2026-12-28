'use client'
import { useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { fr } from '../../../lib/erreurs'
const vide = () => ({ texte: '', choix: ['', '', '', ''], bonne: 0 })
export default function AdminQuiz() {
  const [titre, setT] = useState(''), [qs, setQ] = useState([vide()]), [m, setM] = useState('')
  const maj = (i, v) => setQ(qs.map((q, k) => k === i ? { ...q, ...v } : q))
  async function go(e) {
    e.preventDefault()
    const { error } = await supabase.rpc('publier_quiz', { p_titre: titre, p_questions: qs })
    setM(error ? fr(error.message) : 'Quiz publié.'); if (!error) { setT(''); setQ([vide()]) }
  }
  return (<form onSubmit={go}><h2>Quiz de la semaine</h2><input placeholder="Titre" value={titre} onChange={e => setT(e.target.value)} required />
    {qs.map((q, i) => <div className="card" key={i}><label>Question {i + 1}</label><textarea value={q.texte} onChange={e => maj(i, { texte: e.target.value })} required />
      {q.choix.map((c, k) => <input key={k} placeholder={'Choix ' + 'ABCD'[k]} value={c} onChange={e => maj(i, { choix: q.choix.map((x, n) => n === k ? e.target.value : x) })} required />)}
      <label>Bonne réponse</label><select value={q.bonne} onChange={e => maj(i, { bonne: +e.target.value })}>{[...'ABCD'].map((l, k) => <option key={k} value={k}>{l}</option>)}</select></div>)}
    <button type="button" className="alt" onClick={() => setQ([...qs, vide()])}>Ajouter une question</button><button>Publier</button><p>{m}</p>
    <a href="/admin">Retour à l’administration</a></form>)
}
