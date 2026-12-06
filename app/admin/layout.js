import '../globals.css'
export const metadata = { title: 'Administration', robots: 'noindex', icons: { icon: '/logo-icone.svg' } }
export default function AdminLayout({ children }) {
  return (<html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body><div className="stripe" />
    <header><div className="bar"><span className="brand"><img src="/logo-icone.svg" alt="" width="36" height="36" /><b>Administration générale</b></span></div></header><main>{children}</main></body></html>)
}
