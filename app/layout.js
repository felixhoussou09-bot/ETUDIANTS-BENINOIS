import './globals.css'
export const metadata = { title: 'Étudiants du Bénin – travailler ensemble', description: 'Groupes de travail à distance pour les étudiants des universités publiques du Bénin.' }
export default function Layout({ children }) {
  return (<html lang="fr"><body><div className="stripe" />
    <header><b>Étudiants du Bénin</b><nav><a href="/groupes">Mes groupes</a><a href="/rejoindre">Rejoindre</a><a href="/seance">Séance</a><a href="/profil">Mon profil</a><a href="/classement">Classements</a><a href="/tableau-honneur">Tableau d’honneur</a><a href="/admin">Admin</a></nav></header>
    <main>{children}</main></body></html>)
}
