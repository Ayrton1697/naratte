import type { Metadata } from 'next'
import { Manrope, Noto_Sans_JP } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/lib/auth'

const sans = Manrope({ subsets: ['latin'], variable: '--font-inter' })
const japanese = Noto_Sans_JP({ subsets: ['latin'], variable: '--font-japanese' })

export const metadata: Metadata = {
  title: 'Naratte - Learn Japanese',
  description: 'Interactive Japanese learning application',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${sans.className} ${sans.variable} ${japanese.variable}`}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
