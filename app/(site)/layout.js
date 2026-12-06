import '../globals.css'
import Nav from './nav'
export const metadata = { title: 'Étudiants du Bénin – travailler ensemble', description: 'Groupes de travail à distance pour les étudiants des universités publiques du Bénin.', icons: { icon: '/logo-icone.svg', apple: '/logo-icone.png' } }
const WHATSAPP = 'https://wa.me/2290149330921'
export default function Layout({ children }) {
  return (<html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body><div className="stripe" />
    <header><div className="bar"><span className="brand"><img src="/logo-icone.svg" alt="" width="36" height="36" /><b>Étudiants du Bénin</b></span><Nav /></div></header><main>{children}</main>
    <footer className="pied"><p>© {new Date().getFullYear()} Étudiants du Bénin. Tous droits réservés.</p><p><a href={WHATSAPP} target="_blank" rel="noopener">Contacter le créateur sur WhatsApp</a></p></footer></body></html>)
}
