export const DESIGNS = [
  { k: 'b1', label: 'Étoile rouge' }, { k: 'b2', label: 'Couronne' }, { k: 'b3', label: 'Mégaphone violet' }, { k: 'b4', label: 'Pinceau Bénin' },
  { k: 'b5', label: 'Parchemin doré' }, { k: 'b6', label: 'Bleu moderne' }, { k: 'b7', label: 'Néon' }, { k: 'b8', label: 'Coucher de soleil' },
  { k: 'b9', label: 'Billet' }, { k: 'b10', label: 'Rayures drapeau' }, { k: 'b11', label: 'Noir et or' }, { k: 'b12', label: 'Nature verte' },
  { k: 'b13', label: 'Bulle de discussion' }, { k: 'b14', label: 'Fête' },
]
export const lienOk = l => { const t = (l || '').trim(); return !t ? '' : /^(https?:|mailto:|tel:)/i.test(t) ? t : 'https://' + t.replace(/^\/+/, '') }
export const lienTexte = l => (l || '').trim().replace(/^https?:\/\//i, '').replace(/^mailto:|^tel:/i, '').replace(/\/$/, '')
export const waLien = n => { let d = String(n || '').replace(/\D/g, '').replace(/^00/, ''); if (d.length === 8) d = '22901' + d; else if (d.length === 10) d = '229' + d; return d ? 'https://wa.me/' + d : '' }
