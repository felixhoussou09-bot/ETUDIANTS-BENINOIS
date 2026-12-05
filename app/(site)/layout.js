import '../globals.css'
export const metadata = { title: 'Étudiants du Bénin – travailler ensemble', description: 'Groupes de travail à distance pour les étudiants des universités publiques du Bénin.' }
export default function Layout({ children }) {
  return (<html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body><div className="stripe" />
    <header><div className="bar"><b>Étudiants du Bénin</b><nav><a href="/groupes">Mes groupes</a><a href="/rejoindre">Rejoindre</a><a href="/seance">Séance</a>
      <a href="/profil">Mon profil</a><a href="/defis">Défis</a><a href="/notifications">Notifications</a><a href="/etudiants">Étudiants</a><a href="/classement">Classements</a><a href="/tableau-honneur">Tableau d’honneur</a></nav></div></header>
    <main>{children}</main></body></html>)
}
