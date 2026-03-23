import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'GitDigest — Wake up standup-ready',
  description: 'AI-powered daily digest of your GitHub activity. 3 clean standup bullets delivered to your inbox before your alarm goes off.',
  openGraph: {
    title: 'GitDigest — Wake up standup-ready',
    description: 'AI-powered daily digest of your GitHub activity.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
