'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { fr } from '../../../lib/erreurs'
const vide = () => ({ texte: '', choix: ['', '', '', ''], bonne: 0 })
export default function AdminQuiz() {
  const [titre, setT] = useState(''), [qs, setQ] = useState([vide()]), [m, setM] = useState('')
  const [id, setId] = useState(null)
  async function charger() {
    const { data, error } = await supabase.rpc('quiz_admin')
    if (error) return setM(fr(error.message))
    if (data) { setId(data.id); setT(data.titre); setQ(data.questions) }
  }
  useEffect(() => { charger() }, [])
  const retirer = i => { if (window.confirm('Supprimer cette question ? Les points gagnés sur elle seront perdus.')) setQ(qs.filter((_, k) => k !== i)) }
  const maj = (i, v) => setQ(qs.map((q, k) => k === i ? { ...q, ...v } : q))
  async function go(e) {
    e.preventDefault()
    const { error } = id
      ? await supabase.rpc('modifier_quiz', { p_id: id, p_titre: titre, p_questions: qs })
      : await supabase.rpc('publier_quiz', { p_titre: titre, p_questions: qs })
    if (error) return setM(fr(error.message))
    await charger(); setM(id ? 'Modifications enregistrées.' : 'Quiz publié.')
  }
  return (<form onSubmit={go}><h2>{id ? 'Modifier le quiz de la semaine' : 'Quiz de la semaine'}</h2><input placeholder="Titre" value={titre} onChange={e => setT(e.target.value)} required />
    {qs.map((q, i) => <div className="card" key={q.id || i}><label>Question {i + 1}</label><textarea value={q.texte} onChange={e => maj(i, { texte: e.target.value })} required />
      {q.choix.map((c, k) => <input key={k} placeholder={'Choix ' + 'ABCD'[k]} value={c} onChange={e => maj(i, { choix: q.choix.map((x, n) => n === k ? e.target.value : x) })} required />)}
      <label>Bonne réponse</label><select value={q.bonne} onChange={e => maj(i, { bonne: +e.target.value })}>{[...'ABCD'].map((l, k) => <option key={k} value={k}>{l}</option>)}</select>
      {qs.length > 1 && <button type="button" className="alt" onClick={() => retirer(i)}>Supprimer cette question</button>}</div>)}
    <button type="button" className="alt" onClick={() => setQ([...qs, vide()])}>Ajouter une question</button><button>{id ? 'Enregistrer les modifications' : 'Publier'}</button><p>{m}</p>
    <a href="/admin">Retour à l’administration</a></form>)
}
