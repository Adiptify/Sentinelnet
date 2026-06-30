import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Canary Guardian — Home SOC',
  description: 'AI-powered IoT threat detection and deception platform',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#0A1628] text-gray-100 font-sans antialiased">
        {children}
      </body>
    </html>
  )
}
