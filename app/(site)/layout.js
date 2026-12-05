import '../globals.css'
import Nav from './nav'
export const metadata = { title: 'Étudiants du Bénin – travailler ensemble', description: 'Groupes de travail à distance pour les étudiants des universités publiques du Bénin.' }
export default function Layout({ children }) {
  return (<html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body><div className="stripe" />
    <header><div className="bar"><a href="/" className="brand"><b>Étudiants du Bénin</b></a><Nav /></div></header><main>{children}</main></body></html>)
}
