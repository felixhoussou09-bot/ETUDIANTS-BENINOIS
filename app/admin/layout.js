import '../globals.css'
export const metadata = { title: 'Administration', robots: 'noindex' }
export default function AdminLayout({ children }) {
  return (<html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body><div className="stripe" />
    <header><div className="bar"><b>Administration générale</b></div></header><main>{children}</main></body></html>)
}
