import './globals.css'

export const metadata = {
  title: 'С Новым годом, мамуля ✨',
  description: 'Сделано с любовью',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  )
}