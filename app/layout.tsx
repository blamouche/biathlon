import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Biathlon World Cup – Calendrier',
  description: 'Calendrier de la Coupe du Monde de biathlon : ajoutez chaque course à votre agenda.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="antialiased">{children}</body>
    </html>
  )
}
