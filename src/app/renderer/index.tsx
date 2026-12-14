import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { applyTheme } from '@/theme/apply'
import type { Settings } from '@/settings/schema'
import '@/theme/tokens.css'

const overlay = new URLSearchParams(location.search).has('overlay')
const Overlay = lazy(() => import('@/modules/screenshot/Overlay'))
const App = lazy(() => import('./App'))

function Root({ initial }: { initial: Settings }) {
  const [prefs, setPrefs] = useState(initial)
  useEffect(() => window.deskHub.onSettings(next => {
    applyTheme(next.appearance)
    setPrefs(next)
  }), [])
  return <Suspense>{overlay ? <Overlay /> : <App prefs={prefs} />}</Suspense>
}

window.deskHub.settings().then(initial => {
  applyTheme(initial.appearance)
  createRoot(document.getElementById('root')!).render(<Root initial={initial} />)
})
