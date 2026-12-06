'use client'
import { supabase } from '../../lib/supabase'
import { fileUrl } from '../../lib/img'
import { DESIGNS, lienOk, lienTexte, waLien } from '../../lib/designs'
const Star = () => <svg viewBox="0 0 24 24" width="58" height="58" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z" fill="#d4202f" stroke="#f5c400" strokeWidth="1.4" strokeLinejoin="round" /></svg>
const IC = { b1: <Star />, b2: '👑', b3: '📢', b5: '🎀', b6: '⚡', b7: '✨', b8: '🌅', b9: '🎟️', b11: '🏆', b12: '🌿', b13: '💬', b14: '🎉' }
export default function Banniere({ a }) {
  const k = DESIGNS.some(d => d.k === a.design) ? a.design : DESIGNS[(a.id || 0) % DESIGNS.length].k
  const corps = (<div className="ban-in">{IC[k] && <span className="ic">{IC[k]}</span>}<small>Publicité</small><h3>{a.titre}</h3>{a.description && <p>{a.description}</p>}{a.image && <img src={fileUrl(supabase, a.image)} alt="" />}{(a.lien || a.whatsapp) && <div className="liens">{a.lien && <a className="lien" href={lienOk(a.lien)} target="_blank" rel="noopener">🔗 {lienTexte(a.lien)}</a>}{a.whatsapp && <a className="lien wa" href={waLien(a.whatsapp)} target="_blank" rel="noopener">💬 WhatsApp : {a.whatsapp}</a>}</div>}</div>)
  return <div className={'ban ' + k}>{corps}</div>
}
