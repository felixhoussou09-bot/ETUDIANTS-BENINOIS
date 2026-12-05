import Vitrine from './vitrine'
const F = [['#0a7a4b', 'Groupes de travail', 'Réunissez les étudiants de votre établissement et gardez une trace de ce que le groupe a retenu.', 'M12 12a4 4 0 100-8 4 4 0 000 8zm-8 9a8 8 0 0116 0z'],
  ['#e0a800', 'Défis et points', 'Relevez des défis, gagnez des points et des badges Mérite, Bronze, Argent et Or.', 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'],
  ['#d4202f', 'Classements', 'Comparez-vous au niveau général, de votre université ou de votre établissement.', 'M4 20V10h4v10zm6 0V4h4v16zm6 0v-7h4v7z']]
export default function Home() {
  return (<><div className="hero"><svg viewBox="0 0 200 140" width="200" aria-hidden="true"><rect x="20" y="30" width="75" height="90" rx="6" fill="#0a7a4b"/><rect x="105" y="30" width="75" height="90" rx="6" fill="#06402a"/><circle cx="100" cy="28" r="16" fill="#f5c400"/><circle cx="172" cy="20" r="8" fill="#d4202f"/><path d="M38 55h40M38 72h40M38 89h26M123 55h40M123 72h40M123 89h26" stroke="#fff" strokeWidth="5" strokeLinecap="round"/></svg><h1>Travaillez ensemble,<br />chacun chez soi.</h1>
    <p>Créez un groupe avec les étudiants de votre établissement, relevez des défis, gagnez des points et montez dans les classements. Gratuit.</p>
    <p><a href="/inscription"><button>Créer mon compte</button></a><a href="/connexion"><button className="alt">Se connecter</button></a></p></div>
    <Vitrine />
    <div className="feat">{F.map(([c, t, d, p]) => <div className="card" key={t}><svg viewBox="0 0 24 24" fill={c} aria-hidden="true"><path d={p} /></svg><h2>{t}</h2><p>{d}</p></div>)}</div>
    <p><a href="/tableau-honneur">Voir le tableau d’honneur →</a></p></>)
}
