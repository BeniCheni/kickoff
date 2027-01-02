import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { ReactNode } from 'react'
import { connection } from 'next/server'
import { clockSnapshotAt } from '../../src/lib/clock'
import { RequestClock } from '../../src/lib/RequestClock'
import { LATE_BOOT } from './boot'
import { ThemeAttributes } from './theme-attributes'

const themeScript = readFileSync(path.join(process.cwd(), 'generated/theme-boot.txt'), 'utf8')
const themeCss = readFileSync(path.join(process.cwd(), 'generated/shell.css'), 'utf8').replace(/<\/style/gi, '<\\/style')

export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection()
  const snapshot = clockSnapshotAt(Date.now())
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script data-kickoff-late="" dangerouslySetInnerHTML={{ __html: LATE_BOOT }} />
        <script data-kickoff-theme="" dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* The public page's own title and icons, as index.html has them (lines 6 to 10). They are
            written here and not as Next metadata, which a page rendered per request can send after
            its first HTML. */}
        <title>Kickoff / Brooklyn</title>
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
        <link rel="icon" type="image/png" sizes="64x64" href="/favicon-64.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png" />
        <link rel="apple-touch-icon" sizes="192x192" href="/favicon-192.png" />
        <link rel="preload" href="/fonts/oswald/Oswald.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/kickoff-mono/KickoffMono-Medium.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/libre-caslon-text/LibreCaslonText-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="stylesheet" href="/faces.css" />
        <style data-kickoff-shell="" dangerouslySetInnerHTML={{ __html: themeCss }} />
      </head>
      <body>
        <ThemeAttributes />
        <RequestClock snapshot={snapshot}>
          {children}
        </RequestClock>
      </body>
    </html>
  )
}
